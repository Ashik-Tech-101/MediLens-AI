import csv
from app import ROOT, analyze, rules
counts = {k:[0,0,0] for k in rules.categories}
with (ROOT/'backend/stanford_report_test.csv').open(encoding='utf-8-sig',newline='') as f:
    for n,row in enumerate(csv.DictReader(f),1):
        text = row['Report Impression']
        result = analyze(text or 'nan')
        for k,p in result['labels'].items():
            assert p == bool(result['evidence'][k])
            t = float(row[k] or 0)==1
            c = counts[k]
            c[0]+=int(t and p)
            c[1]+=int(p and not t)
            c[2]+=int(t and not p)
print(n,'reports')
scores=[]
print('Category              TP    FP    FN    F1')
for k,(a,b,c) in counts.items():
    score=round(2*a/(2*a+b+c),3)
    scores.append(score)
    print(f'{k:20} {a:4} {b:5} {c:5} {score:.3f}')
print('Macro F1',round(sum(scores)/len(scores),3))
