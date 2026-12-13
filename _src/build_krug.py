# Собирает «Кругозор» и «Логику» в ../krug-data.js
# Запуск из папки репозитория:  python3 _src/build_krug.py ВЕРСИЯ
import json, re, sys, os, math, random
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '_src')
TYPES = {'p', 'w', 'i', 's', 'e', 'd', 'l'}
RELS = {'auth', 'infl', 'crit', 'dev', 'part', 'rel'}
ERR = []


def err(where, msg):
    ERR.append(f'{where}: {msg}')


def split_rw(s):
    t, _, u = s.partition('||')
    return {'t': t.strip(), 'u': u.strip() or None}


def parse_nodes(path, line_id):
    text = open(path, encoding='utf8').read()
    nodes, lines = [], []
    # линия
    for m in re.finditer(r'^@@@ line ([\w-]+) \| (.+?)\n(.*?)^@@@ end', text, re.S | re.M):
        head, _, body = m.group(3).partition('\n---\n')
        ln = {'id': m.group(1), 'h': m.group(2).strip(), 'key': [], 'p': []}
        for l in head.split('\n'):
            if l.startswith('key:'): ln['key'] = [k.strip() for k in l[4:].split(' | ') if k.strip()]
        ln['p'] = paras(body, path)[0]
        lines.append(ln)
    text = re.sub(r'^@@@ line .*?^@@@ end\n?', '', text, flags=re.S | re.M)
    for chunk in re.split(r'^=== ', text, flags=re.M)[1:]:
        first, _, rest = chunk.partition('\n')
        parts = [x.strip() for x in first.split('|')]
        where = f'{os.path.basename(path)}:{parts[0]}'
        if len(parts) != 3 or parts[1] not in TYPES:
            err(where, 'шапка должна быть «id | тип | название»'); continue
        head, sep, body = rest.partition('\n---\n')
        if not sep: err(where, 'нет строки ---'); continue
        n = {'id': parts[0], 't': parts[1], 'h': parts[2], 'line': line_id, 'q': [], 'key': [], 'rel': [], 'src': [], 'r': []}
        for l in head.split('\n'):
            if not l.strip(): continue
            k, _, v = l.partition(':'); v = v.strip()
            if k == 'years': n['y'] = v
            elif k == 'yr': n['yr'] = int(v)
            elif k == 'tag': n['tag'] = v
            elif k == 'q': n['q'] = [int(x) for x in v.split(',') if x.strip()]
            elif k == 'key': n['key'] = [x.strip() for x in v.split(' | ') if x.strip()]
            elif k == 'rel':
                for r in v.split(','):
                    r = r.strip()
                    if not r: continue
                    a, _, b = r.partition(' ')
                    if a not in RELS: err(where, 'неизвестная связь ' + a)
                    n['rel'].append((a, b.strip()))
            else: err(where, 'неизвестное поле ' + k)
        n['p'], n['ins'], n['src'], n['r'] = paras(body, where)
        if 'yr' not in n and line_id != 'logika': err(where, 'нет yr')
        if not n['key']: err(where, 'нет key (коротко)')
        nodes.append(n)
    return nodes, lines


def paras(body, where):
    out, ins, src, rd, cur = [], [], [], [], []
    lines = body.split('\n'); i = 0
    def flush():
        if cur: out.append(' '.join(cur)); cur.clear()
    while i < len(lines):
        l = lines[i]
        if l.startswith('>>> '):
            flush()
            k, a, w = [x.strip() for x in l[4:].split('|', 2)]
            page = {'k': k, 'a': a, 'w': w, 'p': [], 'n': '', 'r': None, 'at': len(out)}
            buf = []; i += 1
            while i < len(lines) and not lines[i].startswith('<<<'):
                x = lines[i]
                if x.startswith('>> '): page['n'] = x[3:].strip()
                elif x.startswith('@@ '): page['r'] = split_rw(x[3:])
                elif not x.strip():
                    if buf: page['p'].append(' '.join(buf)); buf = []
                else: buf.append(x.strip())
                i += 1
            if buf: page['p'].append(' '.join(buf))
            if k not in ('t', 'p', 'o'): err(where, 'вставка: тип t/p/o')
            ins.append(page); i += 1; continue
        if l.startswith('src:'): flush(); src.append(split_rw(l[4:])); i += 1; continue
        if l.startswith('read:'): flush(); rd.append(split_rw(l[5:])); i += 1; continue
        if l.startswith('## '): flush(); out.append('## ' + l[3:].strip()); i += 1; continue
        # каждая строка исходника — отдельный абзац (так сохраняются перечни вида «A — …», «B — …»)
        if l.strip(): cur.append(l.strip())
        flush()
        i += 1
    flush()
    return out, ins, src, rd


def parse_tests(path):
    items, lv, where0 = [], 1, os.path.basename(path)
    for ln, line in enumerate(open(path, encoding='utf8'), 1):
        line = line.rstrip('\n')
        if not line.strip() or line.startswith('#'): continue
        if re.fullmatch(r'@[123]', line): lv = int(line[1]); continue
        where = f'{where0}:{ln}'
        k = None
        m = re.match(r'\{([\w-]+)\}', line)
        if m: k = m.group(1); line = line[m.end():]
        f = line.split('|'); t = f[0]
        if t == 'c':
            if len(f) < 5: err(where, 'мало полей'); continue
            it = {'t': 'c', 'q': f[1], 'o': f[2:-1], 'e': f[-1]}
        elif t == 'e':
            st = f[1:-1]; wrong = [i for i, s in enumerate(st) if s.startswith('!')]
            if len(wrong) != 1 or len(st) < 3: err(where, 'нужно одно !неверное'); continue
            it = {'t': 'e', 'o': [s.lstrip('!') for s in st], 'a': wrong[0], 'e': f[-1]}
        elif t == 'm':
            pairs = [p.split('=', 1) for p in f[2:-1]]
            if not all(len(p) == 2 for p in pairs) or len(pairs) < 2: err(where, 'пары'); continue
            it = {'t': 'm', 'q': f[1], 'p': pairs, 'e': f[-1]}
        elif t == 'o':
            if len(f) < 4: err(where, 'мало полей'); continue
            it = {'t': 'o', 'q': f[1], 'i': f[2:-1], 'e': f[-1]}
        else:
            err(where, 'тип ' + t); continue
        it['lv'] = lv
        if k: it['_k'] = k
        items.append(it)
    return items


# ---------- раскладка общей карты: время по горизонтали ----------
KNOTS = [(-400, 0), (1600, 40), (1800, 90), (1900, 230), (1950, 420), (2010, 640)]
def xof(yr):
    for (a, xa), (b, xb) in zip(KNOTS, KNOTS[1:]):
        if yr <= b: return xa + (xb - xa) * (max(yr, a) - a) / (b - a)
    return KNOTS[-1][1]


def layout(nodes, edges):
    rnd = random.Random(7)
    idx = {n['id']: i for i, n in enumerate(nodes)}
    N = len(nodes)
    x = np.array([xof(n['yr']) for n in nodes], float)
    band = {'p': 0, 'w': 60, 'i': -60, 's': 30, 'e': -30}
    y = np.array([band.get(n['t'], 0) + rnd.uniform(-40, 40) for n in nodes], float)
    E = [(idx[a], idx[b]) for a, b, _ in edges if a in idx and b in idx]
    for it in range(1500):
        f = np.zeros(N)
        dx = x[:, None] - x[None, :]; dy = y[:, None] - y[None, :]
        d2 = dx * dx + dy * dy + 1.0
        rep = (dy / d2) * 140 * (np.abs(dx) < 55)
        f += rep.sum(1)
        for a, b in E:
            d = y[b] - y[a]; f[a] += 0.02 * d; f[b] -= 0.02 * d
        f += -0.01 * y
        y += np.clip(f, -6, 6) * (1 - it / 1600)
    # не даём подписям наезжать: сдвигаем близкие по вертикали
    for _ in range(200):
        moved = False
        order = np.argsort(x)
        for i in range(N):
            for j in range(N):
                if i < j and abs(x[i] - x[j]) < 46 and abs(y[i] - y[j]) < 13:
                    s = 1 if y[i] >= y[j] else -1
                    y[i] += s * 1.5; y[j] -= s * 1.5; moved = True
        if not moved: break
    y -= y.min() - 20
    for n, xi, yi in zip(nodes, x, y): n['x'] = round(float(xi) + 30, 1); n['yy'] = round(float(yi), 1)


def parse_tables(path):
    out = []
    if not os.path.exists(path): return out
    text = open(path, encoding='utf8').read()
    for m in re.finditer(r'^@@@ table ([\w-]+) \| (.+?)\n(.*?)^@@@ end', text, re.S | re.M):
        tb = {'id': m.group(1), 'h': m.group(2).strip(), 'q': [], 'cols': [], 'ids': [], 'intro': '', 'rows': []}
        for l in m.group(3).split('\n'):
            k, _, v = l.partition(':'); v = v.strip()
            if k == 'q': tb['q'] = [int(x) for x in v.split(',') if x.strip()]
            elif k == 'cols':
                for c in v.split(' | '):
                    i, _, h = c.partition('='); tb['ids'].append(i.strip()); tb['cols'].append(h.strip())
            elif k == 'intro': tb['intro'] = v
            elif k == 'row':
                cells = [x.strip() for x in v.split(' | ')]
                if len(cells) != len(tb['cols']) + 1: err('table ' + tb['id'], 'неверное число ячеек: ' + cells[0])
                tb['rows'].append(cells)
        out.append(tb)
    return out

def parse_followups(path):
    fu = {}
    if not os.path.exists(path): return fu
    cur = None
    for ln, line in enumerate(open(path, encoding='utf8'), 1):
        line = line.rstrip('\n')
        if not line.strip() or line.startswith('# '): continue
        if line.startswith('## '): cur = int(line[3:]); fu[cur] = []; continue
        if line.startswith('? '): fu[cur].append([line[2:].strip(), '']); continue
        if line.startswith('= '):
            if not fu[cur] or fu[cur][-1][1]: err(f'followups:{ln}', 'ответ без вопроса')
            else: fu[cur][-1][1] = line[2:].strip()
            continue
        err(f'followups:{ln}', 'непонятная строка')
    for n, qs in fu.items():
        if any(not a for _, a in qs): err(f'followups {n}', 'вопрос без ответа')
    return fu

def parse_diss(path):
    out = {'groups': [], 'bib': []}
    if not os.path.exists(path): return out
    for line in open(path, encoding='utf8'):
        line = line.rstrip('\n')
        if not line.strip() or line.startswith('# '): continue
        if line.startswith('@@ group '):
            h, _, note = line[9:].partition(' | '); out['groups'].append({'h': h.strip(), 'note': note.strip(), 'ids': []})
        elif line.startswith('ids:'): out['groups'][-1]['ids'] = line[4:].split()
        elif line.startswith('@@ bib '): out['bib'].append({'h': line[7:].strip(), 'items': []})
        elif line.startswith('- '): out['bib'][-1]['items'].append(line[2:].strip())
        else: err('diss', 'непонятная строка: ' + line[:40])
    return out

def parse_chains(path):
    out = []
    if not os.path.exists(path): return out
    for ln, line in enumerate(open(path, encoding='utf8'), 1):
        line = line.rstrip('\n')
        if not line.strip() or line.startswith('#'): continue
        f = [x.strip() for x in line.split(' | ')]
        if len(f) != 5: err(f'chains:{ln}', 'нужно 5 полей'); continue
        out.append({'id': f[0], 'reg': f[1], 'sph': f[2], 'idea': f[3], 'res': f[4]})
    return out

def main():
    ver = sys.argv[1] if len(sys.argv) > 1 else 'dev'
    nodes, lines, tests = [], [], {}
    kdir = os.path.join(SRC, 'krugozor')
    for fn in sorted(os.listdir(kdir)):
        p = os.path.join(kdir, fn)
        if fn.endswith('-tests.txt'): tests[fn[:-10]] = parse_tests(p)
        elif fn.endswith('.txt'):
            lid = re.sub(r'\d*\.txt$', '', fn).split('-')[0]
            ns, ls = parse_nodes(p, lid); nodes += ns; lines += ls
    ldir = os.path.join(SRC, 'logika')
    lnodes, ltests = [], []
    for fn in sorted(os.listdir(ldir)):
        p = os.path.join(ldir, fn)
        if fn.endswith('-tests.txt'): ltests += parse_tests(p)
        elif fn.endswith('.txt'): lnodes += parse_nodes(p, 'logika')[0]
    ids = {n['id'] for n in nodes}
    if len(ids) != len(nodes): err('nodes', 'повтор id')
    lids = {n['id'] for n in lnodes}
    edges = []
    for n in nodes:
        for r, b in n['rel']:
            if b not in ids: err(n['id'], 'связь на несуществующий ' + b)
            else: edges.append((n['id'], b, r))
        for p in n['p']:
            for m in re.finditer(r'\[\[([\w-]+)', p):
                if m.group(1) not in ids | lids: err(n['id'], 'ссылка [[' + m.group(1) + ']]')
        del n['rel']
    for ln in lines:
        for p in ln['p']:
            for m in re.finditer(r'\[\[([\w-]+)', p):
                if m.group(1) not in ids: err('line ' + ln['id'], 'ссылка [[' + m.group(1) + ']]')
    for n in lnodes:
        n.pop('rel', None)
        for p in n['p']:
            for m in re.finditer(r'\[\[([\w-]+)', p):
                if m.group(1) not in ids | lids: err(n['id'], 'ссылка [[' + m.group(1) + ']]')
    for k, its in list(tests.items()) + [('logika', ltests)]:
        for it in its:
            if it.get('_k') and it['_k'] not in ids | lids: err('tests ' + k, 'нет узла ' + it['_k'])
    tables = parse_tables(os.path.join(SRC, 'tables.txt'))
    diss = parse_diss(os.path.join(SRC, 'diss.txt'))
    chains = parse_chains(os.path.join(SRC, 'chains.txt'))
    for c in chains:
        if c['id'] not in ids: err('chains', 'нет узла ' + c['id'])
    for g in diss['groups']:
        for i in g['ids']:
            if i not in ids: err('diss ' + g['h'], 'нет узла ' + i)
    for tb in tables:
        for i in tb['ids']:
            if i and i not in ids: err('table ' + tb['id'], 'нет узла ' + i)
    # одиночки на карте
    deg = {i: 0 for i in ids}
    for a, b, _ in edges: deg[a] += 1; deg[b] += 1
    for i, d in deg.items():
        if d == 0: err(i, 'нет ни одной связи')
    if ERR:
        print('\n'.join(ERR)); sys.exit(1)
    layout(nodes, edges)
    data = {'version': ver, 'lines': lines, 'nodes': nodes, 'edges': edges, 'tests': tests,
            'logic': {'ch': lnodes, 'tests': ltests}, 'tables': tables, 'diss': diss, 'chains': chains, 'fu': parse_followups(os.path.join(SRC, 'followups.txt'))}
    js = 'window.KRUG=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
    open(os.path.join(ROOT, 'krug-data.js'), 'w', encoding='utf8').write(js)
    words = sum(len(' '.join(n['p']).split()) for n in nodes) + sum(len(' '.join(l['p']).split()) for l in lines)
    lw = sum(len(' '.join(n['p']).split()) for n in lnodes)
    print(f"узлов {len(nodes)}, связей {len(edges)}, линий {len(lines)}, тестов {sum(len(v) for v in tests.values())}, "
          f"слов {words}; логика: глав {len(lnodes)}, слов {lw}, тестов {len(ltests)}; байт {len(js.encode())}")


main()
