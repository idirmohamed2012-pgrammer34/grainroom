# -*- coding: utf-8 -*-
import tr_ar_1, tr_ar_2, tr_ar_3, tr_ar_4, tr_conv, tr_v2
T = {}
for _m in (tr_ar_1, tr_ar_2, tr_ar_3, tr_ar_4): T.update(_m.T)

def tool(t):
    d = T.get(t['slug'])
    if d is None: d = tr_conv.make(tr_conv.AR, t['slug'])
    if d is None: d = tr_v2.get('ar', t['slug'])
    return d
