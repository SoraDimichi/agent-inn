"""Draws the figures as CSS backgrounds and writes site/art.css.

A figure becomes a stack of flat rectangles, one em is one stitch. Run: python3 workshop/draw.py
"""
import random
from multiprocessing import Pool
from pathlib import Path

from figures import COLOURS, COUNTRY, EYELIDS, FIGURES, MUG_COLOURS, WINDOW_FRAME, WINDOW_SILL

ART_CSS = Path(__file__).parent.parent / 'site' / 'art.css'

GUESTS = ('cron', 'nit', 'webster', 'you', 'dolores', 'babel', 'maestro')
# Most figures have a class with their name. These do not.
SELECTORS = {
    **{guest: f'.{guest} .bot' for guest in GUESTS},
    'mug': '.mug, .bot::after',
    'side': '.table::before, .table::after',
    'zzz': '.biscuit::after',
    'needle': '.keeper::before',
    'tail': '.keeper::after',
    'wave': '.human::before',
}
THINGS = (
    'mug', 'side', 'hearth', 'fire', 'biscuit', 'zzz', 'quill', 'lute', 'book', 'entrance', 'lantern', 'sign',
    'keeper', 'needle', 'tail', 'human', 'wave',
)
# Each flower has a tile of its own size, so the meadow does not repeat in view: tile width, tile height, x, y.
FLOWERS = {'daisy': (23, 19, 3, 2), 'rosebud': (29, 17, 14, 9), 'bell': (31, 23, 8, 14), 'poppy': (27, 13, 21, 5)}
# Large figures take long to plan, and more tries hardly make them smaller.
FEW_TRIES = {'hearth', 'entrance', 'keeper'}


def stitches(rectangle):
    x, y, width, height = rectangle
    return {(i, j) for i in range(x, x + width) for j in range(y, y + height)}


def cover(wanted, allowed):
    """Cover the wanted stitches with few rectangles.

    They may also lie on other allowed stitches: there a higher colour hides them.
    """
    missing, rectangles = set(wanted), []
    while missing:
        best = None
        for x, y in allowed:
            width, height = 0, 0
            while (x + width, y) in allowed:
                width += 1
            while width:
                height += 1
                rectangle = (x, y, width, height)
                gain = len(missing & stitches(rectangle))
                score = (gain, -width * height)
                if gain and (best is None or score > best[0]):
                    best = (score, rectangle)
                fitting = 0
                while fitting < width and (x + fitting, y + height) in allowed:
                    fitting += 1
                width = fitting
        rectangles.append(best[1])
        missing -= stitches(best[1])
    return rectangles


def plan(name):
    """The shortest stack of (colour, rectangle) for a figure, the top one first.

    The order of the colours decides how many rectangles it takes, so this tries many orders.
    """
    parts = {}
    for y, row in enumerate(FIGURES[name]):
        for x, colour in enumerate(row):
            if colour != '.':
                parts.setdefault(colour, set()).add((x, y))
    order = sorted(parts, key=lambda colour: -len(parts[colour]))
    shuffle, best = random.Random(1804).shuffle, None
    for _ in range(6 if name in FEW_TRIES else 60):
        stack = []
        for i, colour in enumerate(order):
            allowed = set().union(*(parts[later] for later in order[i:]))
            stack += [(colour, rectangle) for rectangle in cover(parts[colour], allowed)]
            if best and len(stack) >= len(best):
                break
        else:
            best = stack
        shuffle(order)
    painted = {stitch: colour for colour, rectangle in best for stitch in stitches(rectangle)}
    figure = {stitch: colour for colour, part in parts.items() for stitch in part}
    assert painted == figure, f'{name}: the rectangles do not give the figure'
    return best[::-1]


def moved(stack, dx, dy):
    return [(colour, (x + dx, y + dy, width, height)) for colour, (x, y, width, height) in stack]


def em(number):
    return f'{number}em' if number else '0'


def wrapped(parts):
    """A CSS value with one background layer after the other, in lines of 150 characters at most."""
    lines = ['']
    for part in [f'{part},' for part in parts[:-1]] + [f'{parts[-1]};']:
        if len(lines[-1]) + len(part) > 150:
            lines.append('')
        lines[-1] = f'{lines[-1]} {part}'.lstrip()
    return '\n    '.join(lines)


def layers(stack):
    names = {**COLOURS, **MUG_COLOURS}
    return wrapped([f'var(--t-{names[colour]}) {em(x)} {em(y)}/{em(w)} {em(h)}' for colour, (x, y, w, h) in stack])


def rule(selector, stack, size=None, eyelids=None):
    lines = [f'  width: {em(size[0])}; height: {em(size[1])};'] if size else []
    lines += [f'  --lids: {layers(eyelids)}'] if eyelids else []
    return '\n'.join([f'{selector} {{', *lines, f'  --art: {layers(stack)}', '}'])


def main():
    with Pool() as pool:
        stacks = dict(zip(FIGURES, pool.map(plan, FIGURES)))
    window = [layer for name, place in WINDOW_SILL.items() for layer in moved(stacks[name], *place)] + WINDOW_FRAME
    rules = [
        # A guest needs more room than the figure: the mug stands beside it. style.css gives that size.
        *(rule(SELECTORS[name], stacks[name], eyelids=EYELIDS.get(name)) for name in GUESTS),
        *(rule(SELECTORS.get(name, f'.{name}'), stacks[name], size=(len(FIGURES[name][0]), len(FIGURES[name]))) for name in THINGS),
        rule('.window', COUNTRY),
        rule('.window::after', window),
    ]
    meadow = [
        f'conic-gradient(from 270deg at {em(w)} {em(h)}, var(--{COLOURS[colour]}) 90deg, #0000 0)'
        f' {em(left + x)} {em(top + y)}/{em(tile_w)} {em(tile_h)}'
        for name, (tile_w, tile_h, left, top) in FLOWERS.items()
        for colour, (x, y, w, h) in stacks[name]
    ]
    ART_CSS.write_text('\n'.join([
        '/* Generated by workshop/draw.py from workshop/figures.py. Do not edit.',
        '   Each layer is a flat rectangle: colour x y/width height. The first one is on top, one em is one stitch.',
        '   --t-<colour> is a tile of that colour. */',
        ':root {',
        *(f'  --t-{name}: linear-gradient(var(--{name}) 0 0);' for name in COLOURS.values()),
        '}',
        '.bot, .mug { --t-drink: linear-gradient(var(--drink) 0 0); --t-top: linear-gradient(var(--top) 0 0); }',
        '',
        *rules,
        'header::before, main::before, .entrance::after {\n  --art: ' + ',\n    '.join(meadow) + ';\n}',
    ]) + '\n', encoding='utf-8')
    print(f'{len(stacks)} figures, {ART_CSS.stat().st_size} bytes in {ART_CSS.name}')


if __name__ == '__main__':
    main()
