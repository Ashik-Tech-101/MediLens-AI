import unittest
from extract import extended

class Tests(unittest.TestCase):
    def test_terms(self):
        for text,name in [('diabetes mellitus type 2','Type 2 diabetes'),('Hypertension','Hypertension'),('CKD','Chronic kidney disease'),('Asthma','Asthma')]:
            self.assertEqual(extended(text)['hits'][0]['name'],name)

    def test_context(self):
        matches=extended('No pneumonia but asthma present. Family history of diabetes. History of stroke. Cannot exclude anemia. Possible migraine.')['hits']
        self.assertEqual([h['status'] for h in matches],['Negated','Mention','Family','History','Uncertain','Uncertain'])

    def test_cause(self):
        self.assertEqual(extended('Anemia.')['causes'],[])
        self.assertEqual(extended('Anemia due to iron deficiency.')['causes'],['Anemia due to iron deficiency.'])

    def test_units(self):
        result=extended('Glucose 91 mg/dL. Glucose 5.2 mmol/L. HbA1c: 7%. BP 121/78 mmHg. Creatinine 1.2.')
        self.assertEqual([(v['value'],v['unit']) for v in result['values']],[(91,'mg/dl'),(5.2,'mmol/l'),(7,'%'),(121,'mmHg'),(78,'mmHg')])

if __name__=='__main__':
    unittest.main()
