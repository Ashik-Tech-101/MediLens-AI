# Verbatim excerpts from Clinical Report Analyzer.ipynb and text2bioc.py

import os, re, string

categories = ["Cardiomegaly", "Lung Lesion", "Airspace Opacity", "Edema", "Consolidation",
              "Pneumonia", "Atelectasis", "Pneumothorax", "Pleural Effusion",
              "Pleural Other", "Fracture"]

def get_dict(path):
    label_to_mention = {}
    mention_files = os.listdir(path)

    for f in mention_files:
        with open(os.path.join(path, f)) as mention_file:
            condition = os.path.basename(f)[:-4]
            condition = condition.replace("_", " ").title()
            if condition not in label_to_mention:
                label_to_mention[condition] = []

            for line in mention_file:
                label_to_mention[condition].append(line.split("\n")[0])
    return label_to_mention

def get_mention_keywords(observation):
    if observation in mentions:
        return mentions[observation]
    else:
        return []

def clean(sentence):
    punctuation_spacer = str.maketrans({key: f"{key} " for key in '.,'})
    lower_sentence = sentence.lower()
    corrected_sentence = re.sub('and/or', 'or', lower_sentence)
    corrected_sentence = re.sub('(?<=[a-zA-Z])/(?=[a-zA-Z])', ' or ', corrected_sentence)
    clean_sentence = corrected_sentence.replace('..', '.')
    clean_sentence = clean_sentence.translate(punctuation_spacer)
    clean_sentence = ' '.join(clean_sentence.split())
    return clean_sentence

def get_labels(sentence_l):
    """
    Returns a dictionary that indicates presence of categories in
    sentences within the impression section of the report.
    Only set a label to True if no 'negative words' appeared in the sentence.
    hint: loop over the sentences array and use get_mention_keywords() function.
    
    Args: 
        sentence_l (array of strings): array of strings representing impression section
    Returns:
        observation_d (dict): dictionary mapping observation from CATEGORIES array to boolean value
    """
    # Notice that all of the negative words are written in lowercase
    negative_word_l = ["no", "not", "doesn't", "does not", "have not", "can not", "can't", "n't"]
    observation_d = {}
    
    # Initialize the observation dictionary 
    # so that all categories are not marked present.
    for cat in categories:
        
        # Initialize category to not present.
        observation_d[cat] = False

    # Loop through each sentence in the list of sentences
    for s in sentence_l:
        
        # make the sentence all lowercase
        s = s.lower()
        
        # Initialize the flag to indicate no negative mentions (yet)
        negative_flag = True
        
        # Go through all the negative words in the list
        for neg in negative_word_l:
            
            # Check if the word is a substring in the sentence
            if neg in s:
                # set the flag to indicate a negative mention
                negative_flag = False
                
                # Once a single negative mention is found,
                # you can stop checking the remaining negative words
                break

        # When a negative word was not found in the sentence,
        # check for the presence of the diseases
        if negative_flag != False:
            
            # Loop through the categories list
            for cat in categories:
                
                # Loop through each phrase that indicates this category
                for phrase in get_mention_keywords(cat):

                        # make the phrase all lowercase
                        phrase = phrase.lower()
                        
                        # Check if the phrase is a substring in the sentence
                        if phrase in s: 
                            
                            # Set the observation dictionary
                            # to indicate the presence of this category
                            observation_d[cat] = True
    
    return observation_d

def printable(s, func=None):
    """
    Return string of ASCII string which is considered printable.

    Args:
        s(str): string
        func: function to convert non-ASCII characters
    """
    out = ''
    for c in s:
        if c in string.printable:
            out += c
        elif func is not None:
            out += func(c)
        else:
            logging.warning('Cannot convert char: %s', c)
    return out
