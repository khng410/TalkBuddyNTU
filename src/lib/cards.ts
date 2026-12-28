/** A question for the class, with the ways into an answer. */
export type Card = { question: string; starters: string[] };

const card = (question: string, ...starters: string[]): Card => ({ question, starters });

/** Ready cards by class level. English only; in other languages the tutor types the question. */
export const CARDS: Record<string, Card[]> = {
  A1: [
    card('What is your name, and where are you from?', 'My name is …', 'I am from …'),
    card('What food do you like?', 'I like …', 'My favourite food is …'),
    card('Who is in your family?', 'In my family there are …', 'My mother is …'),
    card('What do you do in the morning?', 'I get up at …', 'Then I …'),
    card('What colour do you like, and why?', 'I like … because …', 'My bag is …'),
    card('What is in your room?', 'There is a …', 'There are some …'),
    card('What animal do you like?', 'I like … because they are …', 'I have a …'),
    card('What is the weather like today?', 'Today it is …', 'I think it is …'),
    card('What can you do well?', 'I can …', 'I am good at …'),
    card('When is your birthday?', 'My birthday is in …', 'On my birthday I …'),
  ],
  A2: [
    card('What did you do last weekend?', 'Last weekend I …', 'After that, I …'),
    card('Tell us about your best friend.', 'My best friend is …', 'We often … together.'),
    card('How do you get to university?', 'I usually go by …', 'It takes about …'),
    card('What do you like to do in your free time?', 'In my free time I …', 'I enjoy … because …'),
    card('Where would you like to go on holiday?', 'I would like to go to …', 'I want to see …'),
    card('Order a meal at a café.', 'Can I have …, please?', 'I would like …'),
    card('Describe your hometown.', 'My hometown is …', 'There is … near my house.'),
    card('What is your favourite film or song?', 'My favourite … is …', 'It is about …'),
    card('What are you going to do tonight?', 'Tonight I am going to …', 'Maybe I will …'),
    card('Ask the way to the library.', 'Excuse me, how can I get to …?', 'Is it far from here?'),
  ],
  B1: [
    card('Describe a trip you will never forget.', 'The most memorable trip was …', 'What I remember best is …'),
    card('Is it better to study alone or with friends?', 'In my opinion, …', 'On the other hand, …'),
    card('What job would you like, and why?', 'I would love to work as …', 'The reason is that …'),
    card('How has your phone changed your daily life?', 'Before I had a phone, I …', 'Nowadays I …'),
    card('What would you show a visitor in Nha Trang?', 'First, I would take them to …', 'They should try …'),
    card('Talk about a mistake that taught you something.', 'Once I …', 'Since then, I have …'),
    card('What helps you when you feel stressed?', 'When I feel stressed, I …', 'It helps me because …'),
    card('Would you rather live in a city or the countryside?', 'I would rather … than …', 'The main advantage is …'),
    card('What skill do you want to learn this year?', 'I have always wanted to …', 'To do that, I need to …'),
    card('Tell us about someone you admire.', 'I really admire … because …', 'One thing they did was …'),
  ],
  B2: [
    card('Should university attendance be compulsory?', 'I am in favour of … because …', 'Some people argue that …, but …'),
    card('How is tourism changing Nha Trang?', 'One clear effect is …', 'At the same time, …'),
    card('Would you work from home forever?', 'It depends on …', 'The downside would be …'),
    card('Do social networks bring people closer?', 'To some extent, …', 'In my experience, …'),
    card('What would you change about your education so far?', 'If I could change one thing, I would …', 'That way, students would …'),
    card('Is money the best measure of success?', 'I would define success as …', 'Money matters, but …'),
    card('What should be done about plastic on the beach?', 'The most effective step would be …', 'Unless we …, …'),
    card('Should everyone learn a second foreign language?', 'There is a strong case for …', 'However, not everyone …'),
    card('Talk about a decision that was hard to make.', 'I was torn between … and …', 'In the end, I …'),
    card('Are online classes as good as classroom ones?', 'Compared with …, …', 'What is missing is …'),
  ],
  C1: [
    card('To what extent should AI be used in study?', 'I would draw the line at …', 'The risk of relying on it is that …'),
    card('Does a degree still guarantee a good career?', 'It is no longer a given that …', 'What counts more these days is …'),
    card('How does language shape the way people think?', 'There is some evidence that …', 'When I speak …, I tend to …'),
    card('Should cities limit the number of tourists?', 'The trade-off here is between …', 'A more nuanced approach would be …'),
    card('Is failure necessary for success?', 'I would not go so far as to say …', 'What matters is how …'),
    card('What makes a leader worth following?', 'Above all, a leader should …', 'By contrast, …'),
    card('Has convenience made us less patient?', 'Arguably, …', 'Take, for instance, …'),
    card('Who should pay to protect the environment?', 'The burden ought to fall on …', 'It would be unreasonable to …'),
    card('Are traditions worth keeping when life changes?', 'Some traditions are worth preserving insofar as …', 'Others, however, …'),
    card('What is the most overrated advice you have heard?', 'People often say …, yet …', 'In practice, …'),
  ],
  C2: [
    card('Is there such a thing as objective news?', 'Even the choice of what to report …', 'That said, …'),
    card('Should economic growth always be the goal?', 'The premise that … deserves scrutiny.', 'One could just as easily argue …'),
    card('Can a translation ever be faithful?', 'Something is inevitably lost when …', 'Fidelity to … is not the same as …'),
    card('Does technology widen or narrow inequality?', 'Much hinges on …', 'Far from levelling things, …'),
    card('Is privacy still a realistic expectation?', 'We have quietly traded … for …', 'Were we to …, …'),
    card('Ought we to judge the past by present values?', 'It is tempting to …, but …', 'Context does not excuse …, though it …'),
    card('What do we owe to people we will never meet?', 'Distance does not diminish …', 'The difficulty lies in …'),
    card('Are some ideas too dangerous to debate?', 'I am wary of any claim that …', 'The alternative, however, …'),
    card('Can happiness be a policy goal?', 'Measuring it would require …', 'Governments can at best …'),
    card('Is art valuable if nobody understands it?', 'Its worth need not depend on …', 'Then again, …'),
  ],
};

const known = new Map(Object.values(CARDS).flat().map((c) => [c.question, c]));

/** The card for a question; one of the ready ones keeps its ways into an answer. */
export const cardFor = (question: string): Card => known.get(question) ?? { question, starters: [] };

/** What to prepare for a class: the tutor's own questions, or 3 ready ones that stay the same for that class. */
export function prepFor({ id, language, level, questions }: { id: string; language: string; level: string; questions: string[] }): Card[] {
  if (questions.length) return questions.map(cardFor);
  if (language !== 'English') return [];
  const cards = CARDS[level] ?? CARDS.B1;
  const from = parseInt(id.slice(0, 8), 16);
  // 3 apart in a list of 10, so they are never the same one
  return [0, 3, 6].map((step) => cards[(from + step) % cards.length]);
}
