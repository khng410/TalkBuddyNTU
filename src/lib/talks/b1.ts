import type { Talk, TopicId } from '.';

/** The four questions of a talk follow each other, from easy to harder. The samples are meant to be said, not read. */
export const B1: Record<TopicId, Talk> = {
  technology: {
    questions: [
      {
        question: 'Which app do you use the most, and what for?',
        starters: ['The app I use most is …', 'I mainly use it to …'],
        sample: 'The app I use most is a map app. I mainly use it to find new cafés and to check how long the bus takes. I open it almost every day, even in places I already know.',
      },
      {
        question: 'What did you do before you had that app?',
        starters: ['Before that, I used to …', 'It took longer because …'],
        sample: 'Before that, I used to ask my friends or people on the street. It took longer because some people gave me the wrong directions. But I talked to more people then, and that was nice.',
      },
      {
        question: 'Tell me about a time when technology let you down.',
        starters: ['Once, my …', 'In the end, I …'],
        sample: 'Once, my laptop stopped working the night before a presentation. I hadn’t saved my slides anywhere else, so I had to make them again on a friend’s computer. In the end, I finished at two in the morning. Now I always keep a copy online.',
      },
      {
        question: 'Could you live without your phone for a week?',
        starters: ['I think I could …, but …', 'The hardest part would be …'],
        sample: 'I think I could do it, but it wouldn’t be easy. The hardest part would be talking to my family, because they live far away. On the other hand, I would probably sleep better and read more. Maybe I should try it during the holidays.',
      },
    ],
    phrases: ['It saves me a lot of time.', 'I can’t imagine life without it.'],
  },
  business: {
    questions: [
      {
        question: 'Tell me about a small shop or café that you like.',
        starters: ['There is a … near …', 'I go there because …'],
        sample: 'There is a small coffee shop near my university. I go there because the coffee is cheap and the owner remembers what everyone drinks. It only has six tables, so it always feels friendly.',
      },
      {
        question: 'Why do customers keep going back to it?',
        starters: ['People go back because …', 'Another reason is …'],
        sample: 'People go back because the owner is kind and the prices don’t change much. Another reason is that it’s quiet, so students can work there for hours. I think good service matters more than a beautiful room.',
      },
      {
        question: 'If you opened a small business, what would it be?',
        starters: ['If I had the money, I would open …', 'My customers would be …'],
        sample: 'If I had the money, I would open a shop that repairs and sells old bicycles. My customers would be students, because they need something cheap. I would also let people rent a bicycle for a day to see the coast.',
      },
      {
        question: 'What would be the biggest problem in the first year?',
        starters: ['The biggest problem would be …', 'To solve it, I would …'],
        sample: 'The biggest problem would be finding customers, because nobody would know my shop. To solve it, I would offer free repairs for the first week and ask people to tell their friends. I would also start small, so I wouldn’t lose too much money.',
      },
    ],
    phrases: ['It’s good value for money.', 'We need to find more customers.'],
  },
  travel: {
    questions: [
      {
        question: 'Where did you go on your last trip?',
        starters: ['Last …, I went to …', 'I went there with …'],
        sample: 'Last summer, I went to Da Lat with three friends from my class. We took a night bus and arrived early in the morning. It was much cooler than Nha Trang, so I had to buy a jacket on the first day.',
      },
      {
        question: 'What did you eat there?',
        starters: ['I tried …', 'The best thing was …'],
        sample: 'I tried a lot of street food at the night market. The best thing was a hot rice paper pancake with egg, which was perfect in the cold weather. I also drank warm soy milk every evening.',
      },
      {
        question: 'Did anything go wrong on the trip?',
        starters: ['Everything was fine until …', 'Luckily, …'],
        sample: 'Everything was fine until the second day, when it started to rain and we got lost on our motorbikes. We couldn’t see the road signs. Luckily, a farmer let us wait in her house and gave us tea. Now it’s my favourite memory of the trip.',
      },
      {
        question: 'Do you prefer to plan everything or just go?',
        starters: ['I prefer to …', 'If you don’t plan, …'],
        sample: 'I prefer to plan a little, but not everything. I book the bus and the room, and then I decide the rest when I arrive. If you don’t plan at all, you can waste a lot of time. But if you plan every hour, there are no surprises.',
      },
    ],
    phrases: ['We got lost on the way.', 'It was worth the trip.'],
  },
  education: {
    questions: [
      {
        question: 'What are you studying, and why did you choose it?',
        starters: ['I’m studying …', 'I chose it because …'],
        sample: 'I’m studying tourism at Nha Trang University. I chose it because I like meeting people, and there are many hotels in this city. My cousin works in a hotel too, and her stories always sounded interesting.',
      },
      {
        question: 'Which teacher do you remember best?',
        starters: ['The teacher I remember best is …', 'What made this teacher special was …'],
        sample: 'The teacher I remember best is my history teacher from high school. What made this teacher special was the way she told stories. She never just read from the book. I wasn’t good at history, but I never missed her lessons.',
      },
      {
        question: 'How do you study when an exam is coming?',
        starters: ['First, I …', 'What works for me is …'],
        sample: 'First, I make a list of everything I have to learn. What works for me is studying for forty minutes and then taking a short break. The night before, I try to explain the lesson to a friend. If I can explain it, I know it.',
      },
      {
        question: 'What should schools teach that they don’t teach now?',
        starters: ['I think schools should teach …', 'It would help students to …'],
        sample: 'I think schools should teach students how to look after their money. Many of us live alone for the first time at university, and we spend too much in the first week. It would help students to make a plan and to save a little every month.',
      },
    ],
    phrases: ['I’m getting better at it.', 'I learned it the hard way.'],
  },
  'job-interview': {
    questions: [
      {
        question: 'Can you tell me a little about yourself?',
        starters: ['I’m a … student at …', 'In my free time, I …'],
        sample: 'I’m a third-year business student at Nha Trang University. At the moment, I also work part-time in a bookshop. In my free time, I play football and help to run our English club. I enjoy working with people.',
      },
      {
        question: 'Why would you like to work for us?',
        starters: ['I’d like to work here because …', 'I hope to learn …'],
        sample: 'I’d like to work here because your company gives new people good training. I have also used your service, and I was happy with it. I hope to learn how a big team works. In return, I can bring energy and new ideas.',
      },
      {
        question: 'Tell me about a problem you solved with other people.',
        starters: ['When I was working on …', 'We decided to …'],
        sample: 'When I was working on a group project, one member got ill a week before the deadline. We decided to share her part between the three of us, and we met every evening. We finished on time, and our teacher was happy with the result.',
      },
      {
        question: 'What is something you need to get better at?',
        starters: ['I’m still working on …', 'To improve, I …'],
        sample: 'I’m still working on speaking in front of a lot of people. I get nervous and talk too fast. To improve, I joined a speaking club, and I practise at home with a timer. It’s getting easier, and last month I gave a talk to forty people.',
      },
    ],
    phrases: ['I’m a quick learner.', 'Could you tell me more about the job?'],
  },
  'social-media': {
    questions: [
      {
        question: 'What do you usually look at on social media?',
        starters: ['I usually look at …', 'I don’t really follow …'],
        sample: 'I usually look at cooking videos and photos from my friends. I also follow a few pages that teach English. I don’t really follow famous people, because their lives are so different from mine.',
      },
      {
        question: 'How do you decide what to post?',
        starters: ['Before I post something, I …', 'I never post …'],
        sample: 'Before I post something, I ask myself if I would be happy for my teacher to see it. Most of my posts are photos of food or the sea. I never post pictures of my friends without asking them first.',
      },
      {
        question: 'Have you ever believed something online that wasn’t true?',
        starters: ['Yes, I once believed …', 'Now I always …'],
        sample: 'Yes, I once believed a post about a free concert on the beach. I told all my friends, and we went there, but nobody was there. We felt silly, but we laughed about it. Now I always check another page before I share anything.',
      },
      {
        question: 'Does social media bring you closer to your friends?',
        starters: ['In some ways, yes, because …', 'However, …'],
        sample: 'In some ways, yes, because I can see what my old friends are doing in other cities. We send each other messages every week. However, when we meet, some people look at their phones all the time. So I think it helps, but only if we still talk face to face.',
      },
    ],
    phrases: ['I saw it online.', 'I try not to spend too long on it.'],
  },
  history: {
    questions: [
      {
        question: 'Did you like history lessons at school?',
        starters: ['To be honest, …', 'The part I liked most was …'],
        sample: 'To be honest, I didn’t like them at first, because we had to remember so many dates. The part I liked most was learning how people lived every day. I wanted to know what they ate and what they did for fun.',
      },
      {
        question: 'Tell me about an old place that you have visited.',
        starters: ['I once visited …', 'It made me think about …'],
        sample: 'I once visited the old Cham towers in Nha Trang with my class. Some of them are more than a thousand years old, and they stand on a small hill near the river. It made me think about the people who built them without any modern machines.',
      },
      {
        question: 'What was life like when your grandparents were young?',
        starters: ['When they were young, …', 'They didn’t have …, so …'],
        sample: 'When they were young, life was slower and harder. They didn’t have a television, so in the evening the neighbours sat together and told stories. My grandmother walked an hour to school every day. She says people had less, but they helped each other more.',
      },
      {
        question: 'If you could visit any time in the past, when would you go?',
        starters: ['I would go back to …', 'I’d love to see …'],
        sample: 'I would go back to the time when Hoi An was a busy port. I’d love to see the ships from different countries and hear all the languages in the market. I would only stay for a day, though, because I would miss my phone and my shower.',
      },
    ],
    phrases: ['It goes back hundreds of years.', 'Things were very different back then.'],
  },
  'video-games': {
    questions: [
      {
        question: 'Do you play video games, or did you use to?',
        starters: ['I play … about …', 'I used to play …'],
        sample: 'I used to play a lot when I was in high school. Now I only play about twice a week, usually a football game with my brother. He is younger than me, but he wins almost every time.',
      },
      {
        question: 'Describe a game to someone who has never played it.',
        starters: ['It’s a game where you …', 'To win, you have to …'],
        sample: 'It’s a game where you have a small farm. Every day you water your plants, feed your animals and talk to people in the village. There is no real way to lose. You just try to make your farm a little better, so it’s very relaxing.',
      },
      {
        question: 'What can people learn from playing games?',
        starters: ['Games can teach you to …', 'For example, …'],
        sample: 'Games can teach you to work in a team and to think quickly. For example, in some games every player has a different job, so you have to talk to each other. I also learned many English words from games, because mine weren’t in Vietnamese.',
      },
      {
        question: 'How much gaming is too much?',
        starters: ['It becomes a problem when …', 'A good rule is …'],
        sample: 'It becomes a problem when you stop doing other things, like sleeping, studying or seeing your friends. The number of hours isn’t the same for everyone. A good rule is to finish your work first and then play. If you feel angry when you stop, you probably need a break.',
      },
    ],
    phrases: ['It’s harder than it looks.', 'Let’s play one more round.'],
  },
};
