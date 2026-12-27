"""The figures of the inn as maps. One character is one stitch, a dot is empty.

This file only names the colours, their values are in site/style.css. draw.py turns the figures into CSS.
"""

COLOURS = {
    'k': 'ink', 'l': 'linen', 's': 'stone', 'S': 'stone-dark', 'o': 'oak', 'O': 'oak-dark', 'w': 'weld', 'W': 'weld-dark',
    'y': 'flame', 'f': 'ember', 'm': 'madder', 'M': 'madder-dark', 'b': 'woad', 'B': 'woad-dark', 'g': 'leaf', 'G': 'leaf-dark',
    'r': 'rose', 'R': 'rose-dark', 'p': 'plum', 'P': 'plum-dark', 'n': 'ground', 'c': 'stout',
}
# A mug takes the colours of its drink. In site/style.css the guest or the drink sets them.
MUG_COLOURS = {'d': 'drink', 't': 'top'}

FIGURES = {name: text.split() for name, text in {
    # The guests at the table.
    'cron': '''
.....l.....
.mmm.l.mmM.
.mmmwwwmmM.
..wwwwwwW..
.wwllkllwW.
.wlklklklW.
.wlklklklW.
.wlllllllW.
.wwlmmmlwW.
..wwwwwwW..
...wwwwW...
..w.....W..
..w.....W..
''',
    'nit': '''
...ppppP...
...ppppP...
...wwwwW...
.ppppppppP.
..kkssssS..
..sssswww..
..sksswkw..
..sssswww..
..smmmmmSw.
..mmsssmmw.
.ppplllpPw.
.pppplppPw.
.ppppkppPP.
''',
    'webster': '''
.....l.....
.....l.....
g....l....G
g..ggggG..G
.gggggggGG.
..gklgllG..
gggllglkGGG
..ggggggG..
.gglkkklGG.
g..ggggG..G
g.gg...GG.G
.g.......G.
.g.......G.
''',
    # The free seat.
    'you': '''
....ddd....
.....w.....
.lllllllls.
.lkkkkkkks.
wlklkkklksW
wllklklklsW
wlkkkkkkksW
.lkklllkks.
.lssssssss.
....wwW....
.lllllllls.
.llldddlls.
.lllllllls.
''',
    'dolores': '''
...........
..lllllll..
.lrrrrrrRl.
.lrrrrrrRl.
wwrrrrrrRWW
wwrRRrRRRWW
wwrklrklRWW
wwrpprppRWW
.lrrrrrrR..
.llkrmmmR..
.bbbbbbbbB.
.bbbbbllbB.
.bbbbbbbbB.
''',
    'babel': '''
....bbB....
....kbk....
....blB....
..wwwwwwW..
..bbbbbbB..
..bkbbbkB..
..bblllbB..
wwwwwwwwwwW
bbbbbbbbbbB
bbkbbbbbkbB
bbkbbbbbkbB
bbbblllbbbB
bbbbbbbbbbB
''',
    # With three small helpers in front.
    'maestro': '''
.l.......l....
lllrrrrrlll...
llrrrrrrRll...
llllrrrllll...
l.rkrrrkR.l...
..rkrrrkR.....
..rrrrrrR.....
..rrkkkrR.....
...rrrrR......
.mmwwlwwmM....
.mmmmlmmmM....
.mmmmlmmmM....
gggmmlwwwM....
kgkbbbkwk.....
gggkbkwww.....
...bbb........
''',
    # A mug at the bar, and in the hand of each guest.
    'mug': '''
ttt..
dddss
ddd.s
dddss
ddd..
''',
    # Both ends of the table: a keg and a candle.
    'side': '''
..ooOooOoo..........
.ooOooOooOo.........
.ssssssssSS......y..
OooOooOooOoO....yyf.
OooOooOooOoO....fyf.
OooOooOooOoO.....k..
OooOwwwwoOoO....lls.
OooOowwOoOoO....lls.
OooOoWWOoOoO....lls.
OooOooOooOoO....lls.
.ssssssssSS.....lls.
.ooOooOooOo....wwwwW
..ooOooOoo......wwW.
''',
    # The Idle Loop.
    'quill': '''
..........lll
.........llls
........lllss
.......lllss.
......lllss..
.....lllss...
.....llss....
....w.s......
....w........
...k.........
llkllllllll..
lkklkkklkkls.
lllllllllllls
.ssssssssssss
''',
    'lute': '''
.........oo..
..........ooO
.........oOwO
........oO...
.......oO....
......oO.....
..wwwoOw.....
.wwwwoOww....
wwwwkkwwwW...
wwwkkkkwwW...
wwwkkkkwwW...
wwwwkkwwWW...
.wwwoowwW....
..wwwwWW.....
''',
    'book': '''
.....y.......
....yy.......
....yfy......
.....k.......
....lll......
....lll......
....lls......
.lll.l.llllS.
lllllSlllllll
lkkklSlkkkkll
lllllSlllllll
lkkkkSlkkklll
lllllSlllllll
mmmmmMmmmmmmm
''',
    # The fireside.
    'hearth': '''
ssssssssssssssssssssssssssssssssssss
ssssssssssssssssssssssssssssssssssss
.SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS.
..sssSsssssSsssssSsssssSsssssSssss..
..sssSsssssSsssssSsssssSsssssSssss..
..SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS..
..SsssssSsssssSsssssSsssssSsssssSs..
..SsssssSsssssSsssssSsssssSsssssSs..
..SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS..
..sssSsssSSkkkkkkkkkkkkkkSSssSssss..
..sssSsssSkkkkkkkkkkkkkkkkSssSssss..
..SSSSSSSkkkkkkkkkkkkkkkkkkSSSSSSS..
..SsssssSkkkkkkkkkkkkkkkkkksssssSs..
..SsssssSkkkkkkkkkkkkkkkkkksssssSs..
..SSSSSSSkkkkkkkkkkkkkkkkkkSSSSSSS..
..sssSssskkkkkkkkkkkkkkkkkkssSssss..
..sssSssskkkkkkkkkkkkkkkkkkssSssss..
..SSSSSSSkkkkkkkkkkkkkkkkkkSSSSSSS..
..SsssssSkkkkkkkkkkkkkkkkkksssssSs..
..SsssssSkkkkkkkkkkkkkkkkkksssssSs..
..SSSSSSSkkkkkkkkkkkkkkkkkkSSSSSSS..
..sssSssskkkkkkkkkkkkkkkkkkssSssss..
..sssSssskkkkkkkkkkkkkkkkkkssSssss..
..SSSSSSSkkkkkkkkkkkkkkkkkkSSSSSSS..
ssssssssssssssssssssssssssssssssssss
SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS
''',
    'fire': '''
......m.......
......mm...m..
..m..mfm...m..
..mm.mffm.mm..
.mfm.mfffmmfm.
.mffmffwffmfm.
.mfffwwwffffm.
mffwwwywwwffm.
mfwwwyyywwwfm.
mfwwyyyyywwfm.
.mfwyyyyywfm..
OoooooooooooOO
.OOoooooooOOO.
''',
    # An old monitor in an armchair, a cat asleep on the warm top, the tapestry on the knees.
    'keeper': '''
...w.....w................
...ww...ww....wwwwww......
...wwwwwwwwwwwowwowwww....
...wkkwkkwwwwwowwowwoww...
...wwwrwwwwwwwowwowwoww...
....lllllwwwwwwwwwwwwww...
.....llllllllllllllls.....
.....lkkkkkkkkkkkkkls.....
.....lkkkwkkkkkwkkkls.....
..mmmlkkwkwkkkwkwkklsmmM..
.mmmmlkkkkkkkkkkkkklsmmmM.
.mwmmlkkkkwkkkwkkkklsmmwM.
.mmmmlkkkkkwwwkkkkklsmmmM.
.mwmmlkkkkkkkkkkkkklsmmwM.
.mmmmlllllllllllglllsmmmM.
.mwmmSSSSSSSSSSSSSSSSmmwM.
.mmmmmmmmbbbbbbbbmmmmmmmM.
mmmmMmmbbbbbbbbbbbbmmmmmmM
mmmmMmllllllllllllllmmmmmM
mwmmMmbbssbbbbbbbbbbmmwmmM
mmmmMGGGssGGGGGGGGGGGmmmmM
mmmmMGGlGGGGrGGGGwGGGmmmmM
mmmmMGlwlGGrmrGGwmwGGmmmmM
mmmmMGGlGGGGrGGGGwGGGmmmmM
MMMMMmmwbbwmmwbbwmmwbMMMMM
.OO..l.l.l.l.l.l.l.l...OO.
''',
    # The robot vacuum, asleep. It has no eyes.
    'biscuit': '''
......ssssSS..........
..llllkkkkkkllll......
lllllllllllllllllS....
slllllllgglllllSSS....
.kkkkkkkkkkkkkkkk..s..
l.lSSSSSSSSSSSS..s.sSs
''',
    'zzz': '''
...........lllll
..............l.
.............l..
............l...
.....llll..lllll
.......l........
......l.........
lll..llll.......
..l.............
.l..............
lll.............
''',
    # The front door.
    'entrance': '''
...........sSSS...........
........ssssSsssSS........
......sSssssSssssSsS......
.....ssSSsssSsssSsssS.....
...sssssSssoOoosSssssSS...
...SssssOoooOOooOossSSS...
..ssSssoOoOOOwOOOoosSssS..
.ssssSooOOwwOwwwOooossssS.
.ssssoooOOwyOyywOoooOsssS.
.ssssoooOOOOOOOOOOooOsSSS.
SSSSOoooOwwyOyywwOooOosssS
ssssOoooOOwyOyywOoooOosssS
ssssOoooOOwwOwwwOoooOosssS
ssssOoooOoOOwwOOOoooOosssS
ssssOoooOoooOoooOoooOosssS
ssssOoooOoooOoooOoooOoSSSS
ssssOoooOoooOoooOoooOosssS
SSSSSSSSSSSSSSooOoooOosssS
ssssSSSSSSSSSSooOoooOosssS
ssssOoooOoooOoooOoooOosssS
ssssOoooOoooOoooOoowOoSSSS
ssssOoooOoooOoooOowowosssS
SSSSOoooOoooOoooOowowosssS
ssssOoooOoooOoooOoowOosssS
ssssOoooOoooOoooOoooOosssS
ssssOoooOoooOoooOoooOoSSSS
ssssSSSSSSSSSSooOoooOosssS
SSSSSSSSSSSSSSooOoooOosssS
ssssOoooOoooOoooOoooOosssS
ssssOoooOoooOoooOoooOosssS
SssssssssssssssssssssssssS
ssssssssssssssssssssssssss
SSSSSSSSSSSSSSSSSSSSSSSSSS
''',
    'lantern': '''
...w...
..wwW..
.wwwwW.
.wyyyW.
.wyfyW.
.wyfyW.
.wyyyW.
.wwwwW.
..wwW..
''',
    'sign': '''
ssssssssssssS
..s.......s..
.oooooooooooO
.olllooooooOO
.owwwssooooOO
.owwwosooooOO
.owwwssooooOO
.owwwooooooOO
.oOOOOOOOOOOO
''',
    # The human who looks in: raincoat, umbrella, one hand free to wave.
    'human': '''
......mmmm.....
...mmmmMmmmm...
..mmmmmMmmmmm..
.mmmmmmMmmmmmm.
.m..mm..S.mm.m.
........S......
...cccc.S......
..ccrrrrS......
..crkrkrS......
..crrrrrS......
...rrmrrS......
..wwwwwwrr.....
.wwwwwwwwr.....
.wwwwwwWS......
.wwwwwwWS......
.wwwwwwW.......
.wwwwwwWW......
..cc..cc.......
..cc..ccc......
''',
    # These three move on their own: the needle and the tail of the cat at the keeper, the waving hand at the human.
    'needle': '''
.....l
....l.
.ssl..
ssww..
s..w..
...w..
''',
    'tail': '''
ww..
.ww.
..w.
..w.
..ww
...o
''',
    'wave': '''
r.r.
rrr.
.rr.
.ww.
.www
..ww
''',
    # The candle and the daisy also stand on the window sill.
    'candle': '''
..y..
.yyf.
.fyf.
..k..
.lls.
.lls.
.lls.
.lls.
.lls.
wwwwW
.wwW.
''',
    # The flowers of the meadow.
    'daisy': '''
..l..
.lwl.
..l..
..g..
.gg..
..gg.
''',
    'rosebud': '''
.r.
rmr
.r.
.g.
gg.
''',
    'bell': '''
.b.
bwb
.b.
.g.
.gg
''',
    'poppy': '''
.w.
wmw
.w.
.g.
gg.
''',
}.items()}


def rectangles(text):
    """'y78,9,3,3 k77,8,5,1' gives [('y', (78, 9, 3, 3)), ('k', (77, 8, 5, 1))].

    That is colour, x, y, width and height. The top one comes first.
    """
    return [(part[0], tuple(int(number) for number in part[1:].split(','))) for part in text.split()]


# The eyelids of the guests, for the blink.
EYELIDS = {
    'cron': rectangles('l3,5,1,2 l7,5,1,2'),
    'nit': rectangles('s3,6,1,1 w7,6,1,1'),
    'webster': rectangles('g3,5,2,2 g6,5,2,2'),
    'dolores': rectangles('r3,6,2,1 r6,6,2,1'),
    'babel': rectangles('b2,9,1,2 b8,9,1,2'),
    'maestro': rectangles('r3,4,1,2 r7,4,1,2'),
}

# The window with the rain is 96 by 34 stitches. That is too large for a map, so it is made of rectangles by hand.
COUNTRY = rectangles('''
    y78,9,3,3 k77,8,5,1 k79,7,1,1 k79,12,1,13 k78,24,3,1
    y17,17,2,3 y22,17,2,3 O19,20,3,4 S24,8,2,4 M17,10,8,2 M15,12,12,2 M13,14,16,2 o15,16,12,8
    g8,24,3,1 g31,24,4,1 g47,24,3,1 g66,24,4,1 g86,24,5,1
    S21,24,6,1 S23,25,9,1 S27,26,14,1 S33,27,24,1 S42,28,34,2 G0,24,96,6
    n86,8,5,2 n84,10,9,3 n82,13,13,4 n84,17,9,2 O88,19,2,5 n36,15,3,2 n35,17,5,3 n34,20,7,3 O37,23,1,1
    P40,20,14,4 P44,18,8,2 P60,19,22,5 P63,17,14,2 P67,15,7,2 P2,20,12,4 P4,18,7,2
    S2,2,92,2 S5,4,16,1 S29,4,20,2 S34,6,9,1 S57,4,13,1 S76,4,16,2 b2,15,92,9 B0,0,96,34
''')
WINDOW_FRAME = rectangles('''
    f41,27,5,1 M45,28,1,2 m41,28,5,2
    l91,28,1,2 l90,26,1,2 l89,24,1,2 M80,29,12,1 m80,28,12,2 B81,27,10,1 b81,26,10,2 W82,25,8,1 w82,24,8,2
    O9,31,7,1 O33,31,9,1 O61,31,8,1 O82,31,6,1 o0,30,96,2 O0,32,96,2
    O24,2,1,28 o23,2,1,28 O48,2,1,28 o47,2,1,28 O72,2,1,28 o71,2,1,28
    O2,8,92,1 o2,7,92,1 o0,0,96,1 O2,1,92,1 o0,0,2,30 O94,0,2,30
''')
# Figures of their own on the window sill: x and y of the top left stitch.
WINDOW_SILL = {'candle': (5, 19), 'daisy': (41, 21)}

for name, rows in FIGURES.items():
    assert len({len(row) for row in rows}) == 1, f'{name}: the rows are not equally long'
    unknown = set(''.join(rows)) - {*COLOURS, *MUG_COLOURS, '.'}
    assert not unknown, f'{name}: no colour for {unknown}'
