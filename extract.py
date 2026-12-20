"""Report indexing, separate from the unchanged chest classifier."""
import re,json
from pathlib import Path

terms=json.loads((Path(__file__).parent/'data/terms.json').read_text(encoding='utf8'))
words=re.compile(r"[\w]+",re.UNICODE)
trie={}
for term,(name,code) in terms.items():
    node=trie
    for token in words.findall(term):
        node=node.setdefault(token,{})
    node.setdefault('',(name,code))
short={'tb','cad','hiv','ckd','aids','uti','gerd','pcos','dka','copd'}
alias={'diabetes mellitus type 2':'Type 2 diabetes','diabetes mellitus type 1':'Type 1 diabetes','diabetes mellitus type ii':'Type 2 diabetes','type ii diabetes mellitus':'Type 2 diabetes','high blood pressure':'Hypertension','anaemia':'Anemia','ckd':'Chronic kidney disease','heart attack':'Myocardial infarction','tb':'Tuberculosis','uti':'Urinary tract infection','copd':'Chronic obstructive pulmonary disease','type 2 diabetes mellitus':'Type 2 diabetes','type 1 diabetes mellitus':'Type 1 diabetes'}
def context(left,right):
    left=left[-320:]
    left=re.split(r'\b(?:but|however|yet|although)\b|[;]',left.lower())[-1]
    if re.search(r'\b(cannot exclude|cannot rule out|cannot be excluded|not ruled out|not excluded|cannot be ruled out)\b',left) or re.match(r'^\s*(?:cannot be ruled out|not ruled out|cannot be excluded|not excluded)',right,re.I):
        return 'Uncertain'
    if re.search(r'\b(no|without|absent|negative|free of|denies|neither|not|ruled out|no evidence of|absence of)\b',left) or re.match(r'^\s*(?:is |was |: *)?(?:absent|negative|ruled out|not seen|not detected|excluded|resolved)\b',right,re.I):
        return 'Negated'
    if re.search(r'\b(family history|mother|father|sister|brother|fhx)\b',left):
        return 'Family'
    if re.search(r'\b(prior|history of|past|previous|hx|resolved)\b',left):
        return 'History'
    if re.search(r'\b(possible|suspected|query|concern for|risk of|may|rule out|suggestive|consider|cannot exclude|likely|probable|vs|versus|evaluate for|screening for|could|cannot rule out|question of)\b|\?',left) or re.match(r'^\s*(?:\?|unlikely|cannot be excluded|suspected|possible)',right,re.I):
        return 'Uncertain'
    return 'Mention'

labs=re.compile(r'\b(HbA1c|A1c|hemoglobin|haemoglobin|Hb|fasting(?: blood)? glucose|glucose|creatinine|LDL|HDL|total cholesterol|cholesterol|triglycerides|TSH|CRP|ALT|AST|platelets|WBC|RBC|eGFR|bilirubin|sodium|potassium|vitamin D|ferritin|calcium|urea|uric acid|albumin|ESR|SpO2|BMI|weight)\b\s*(?:[:=–-]|is|of)?\s*(\d{1,6}(?:\.\d+)?)\s*(mg/dl|mmol/l|g/dl|g/l|mg/l|%|ng/ml|pg/ml|miu/l|uiu/ml|u/l|µmol/l|umol/l|kg|mm/hr|ml/min/1\.73m2|10\^9/l|cells/µl)(?![\w/])',re.I)
def extended(text):
    hits=[]; causes=[];values=[]
    for line in re.split(r'(?<=[.!?])\s+|[\r\n;]+',text):
        line=line.strip()
        if not line:continue
        if re.search(r'\b(due to|caused by|secondary to|because of|attributed to|resulting from|related to|etiology|aetiology|cause:|cause is)\b',line,re.I):
            causes.append(line[:900])
        for m in labs.finditer(line):
            label,number,unit=m.groups()
            label={'hb':'Hemoglobin','haemoglobin':'Hemoglobin','a1c':'HbA1c','hba1c':'HbA1c'}.get(label.lower(),label.upper() if len(label)<=4 else label.capitalize())
            values.append(dict(label=label,unit=unit.lower(),value=float(number),source=m[0]))
        for m in re.finditer(r'\b(?:blood pressure|bp)\s*[:=]?\s*(\d{2,3})\s*/\s*(\d{2,3})\s*mm\s*hg\b',line,re.I):
            for index,label in enumerate(['Systolic BP','Diastolic BP'],1):
                values.append(dict(label=label,unit='mmHg',value=int(m[index]),source=m[0]))
        tok=list(words.finditer(line))
        i=0
        while i<len(tok):
            node=trie;end=i;found=None
            for j in range(i,min(i+25,len(tok))):
                node=node.get(tok[j][0].lower())
                if not node:break
                if '' in node:found=node[''];end=j+1
            if not found:
                i+=1;continue
            start=tok[i].start();stop=tok[end-1].end()
            raw=line[start:stop];key=raw.lower()
            i=end
            if key in short and not raw.isupper():continue
            name,code=found
            label=alias.get(key,raw if raw.isupper() and len(raw)<7 else key.capitalize())
            if label.lower() in short:label=label.upper()
            status=context(line[:start],line[stop:])
            hits.append(dict(name=label,raw=raw,status=status,quote=line[max(0,start-220):stop+260]))
    return dict(hits=hits,causes=causes,values=values)
