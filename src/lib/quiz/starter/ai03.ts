import type { StarterItem } from './index';

export default [
  {
    id: 'starter-AI03-edit-distance',
    stem: 'A spelling tool may insert, delete, or substitute one character at a cost of 1 per edit. What is the minimum cost to change “lane” into “plant”?',
    answer: '2',
    distractors: ['1', '3', '4'],
    explanation: 'Insert p at the start to get “plane”, then replace e with t to get “plant”. One edit cannot suffice: increasing the length by one would require an insertion, which would leave the original e in the result.',
    starterNote: { title: 'NLP Foundations and Text Processing', heading: 'Mechanics', sourceRef: 'missing_topics/nlp_foundations_and_text_processing.md' },
  },
  {
    id: 'starter-AI03-bigram-smoothing',
    stem: 'In a bigram model, 12 training tokens follow “trains”, and 2 of those tokens are “arrive”. The model has 8 possible next tokens. With add-one smoothing, what probability does it assign to “arrive” after “trains”?',
    answer: '3/20',
    distractors: ['2/12', '2/20', '3/13'],
    explanation: 'The count for “arrive” increases from 2 to 3. Each of the eight possible next tokens gains one count, so the total increases from 12 to 20, not just to 13.',
    starterNote: { title: 'Language Modeling and Sequence Models', heading: 'Mechanics: smoothing and evaluation', sourceRef: 'missing_topics/language_modeling_and_sequence_models.md' },
  },
  {
    id: 'starter-AI03-instrument-role',
    stem: 'Nora uses a pulley to lift a crate onto a platform. Which semantic role does the pulley play in the lifting event?',
    answer: 'Instrument',
    distractors: ['Agent', 'Theme (object being moved)', 'Destination'],
    explanation: 'The pulley is the means Nora uses to lift the crate, so it is the instrument. Nora acts, the crate moves, and the platform is where the crate ends up. A semantic role describes participation in the event, not just the part of speech.',
    starterNote: { title: 'Grammars, Parsing, and Semantics', heading: 'Meaning representations', sourceRef: 'missing_topics/grammars_parsing_and_semantics.md' },
  },
  {
    id: 'starter-AI03-extractive-answer',
    stem: 'A reader asks why a train was delayed. Given the relevant incident report, the system must return the exact words answering the question, with start and end positions in the report. Which task directly produces that output?',
    answer: 'Extractive question answering',
    distractors: ['Document retrieval', 'Abstractive summarization', 'Topic classification'],
    explanation: 'An extractive answer is a span of the supplied text, so its positions identify the evidence. Retrieval can find the report but does not select the answer inside it; a generated summary need not reuse the report’s words.',
    starterNote: { title: 'Information Retrieval and Extraction', heading: 'Extraction, question answering, and summarization', sourceRef: 'missing_topics/information_retrieval_and_extraction.md' },
  },
  {
    id: 'starter-AI03-back-translation',
    stem: 'A team training an Urdu-to-English translator has extra English sentences but no Urdu partners for them. Which training pairs would back-translation create from these sentences?',
    answer: 'Synthetic Urdu inputs paired with the original English targets',
    distractors: ['The original English inputs paired with synthetic Urdu targets', 'The original English inputs paired with identical English targets', 'Synthetic Urdu inputs paired with unrelated English targets'],
    explanation: 'A reverse-direction model translates the English sentences into Urdu. Those synthetic Urdu sentences become inputs for the forward model; the original English stays on the target side. Reversing the pairs would train the opposite direction.',
    starterNote: { title: 'Machine Translation and Modern NLP', heading: 'Problem and scope', sourceRef: 'missing_topics/machine_translation_and_modern_nlp.md' },
  },
  {
    id: 'starter-AI03-word-order',
    stem: 'A classifier gives “owls chase mice” and “mice chase owls” identical unigram count vectors. Which change would give these two inputs different feature vectors?',
    answer: 'Add a feature that counts the ordered bigram “owls chase”.',
    distractors: ['Record only whether each unigram is present.', 'Divide each unigram count by the number of words in the input.', 'Multiply each unigram count by its fixed corpus IDF weight.'],
    explanation: 'The ordered pair “owls chase” appears once in the first input and not at all in the second. The individual words, their counts, and the total length are identical, so none of the unigram transformations can distinguish the two inputs.',
    starterNote: { title: 'Text Classification and Sentiment', heading: 'Mechanics: features and classifiers', sourceRef: 'missing_topics/text_classification_and_sentiment.md' },
  },
] satisfies StarterItem<'AI03'>[];
