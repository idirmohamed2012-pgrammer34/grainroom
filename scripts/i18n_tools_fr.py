# -*- coding: utf-8 -*-
import tr_fr_1, tr_fr_2, tr_fr_3, tr_fr_4, tr_conv
T = {}
for _m in (tr_fr_1, tr_fr_2, tr_fr_3, tr_fr_4): T.update(_m.T)

def tool(t):
    d = T.get(t['slug'])
    if d is None: d = tr_conv.make(tr_conv.FR, t['slug'])
    return d
