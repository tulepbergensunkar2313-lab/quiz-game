/** @typedef {import('./utils.js').Question} Question */

/** @returns {Question[]} */
export function getDefaultQuestions() {
  return [
    {
      id: 'dq1', type: 'choice', category: 'Технологии',
      text: 'Какая компания создала операционную систему Android?',
      answers: [
        { id: 'a', text: 'Apple', correct: false },
        { id: 'b', text: 'Google', correct: true },
        { id: 'c', text: 'Microsoft', correct: false },
        { id: 'd', text: 'Samsung', correct: false }
      ],
      timer: 20, points: 1000,
      hint: 'Android был куплен Google в 2005 году.'
    },
    {
      id: 'dq2', type: 'choice', category: 'Игры',
      text: 'В какой игре нужно строить и выживать в мире из блоков?',
      answers: [
        { id: 'a', text: 'Fortnite', correct: false },
        { id: 'b', text: 'Roblox', correct: false },
        { id: 'c', text: 'Minecraft', correct: true },
        { id: 'd', text: 'Among Us', correct: false }
      ],
      timer: 20, points: 1000,
      hint: 'Эта игра была продана Microsoft за 2,5 млрд долларов.'
    },
    {
      id: 'dq3', type: 'choice', category: 'Наука',
      text: 'Какая планета Солнечной системы самая большая?',
      answers: [
        { id: 'a', text: 'Сатурн', correct: false },
        { id: 'b', text: 'Юпитер', correct: true },
        { id: 'c', text: 'Нептун', correct: false },
        { id: 'd', text: 'Марс', correct: false }
      ],
      timer: 20, points: 1000,
      hint: 'Юпитер — газовый гигант, больше всех остальных планет.'
    },
    {
      id: 'dq4', type: 'choice', category: 'Музыка',
      text: 'Какой жанр музыки зародился в Южной Корее и покорил мир?',
      answers: [
        { id: 'a', text: 'J-Pop', correct: false },
        { id: 'b', text: 'K-Pop', correct: true },
        { id: 'c', text: 'Reggaeton', correct: false },
        { id: 'd', text: 'EDM', correct: false }
      ],
      timer: 20, points: 1000,
      hint: 'BTS и BLACKPINK — самые известные представители.'
    },
    {
      id: 'dq5', type: 'choice', category: 'Интернет',
      text: 'Что означает аббревиатура «VPN»?',
      answers: [
        { id: 'a', text: 'Virtual Private Network', correct: true },
        { id: 'b', text: 'Very Personal Number', correct: false },
        { id: 'c', text: 'Video Player Network', correct: false },
        { id: 'd', text: 'Verified Public Node', correct: false }
      ],
      timer: 20, points: 1000,
      hint: 'VPN шифрует интернет-соединение для безопасности.'
    },
    {
      id: 'dq6', type: 'choice', category: 'Кино',
      text: 'Какой фильм Marvel собрал больше всего денег в прокате?',
      answers: [
        { id: 'a', text: 'Мстители: Финал', correct: true },
        { id: 'b', text: 'Человек-паук: Нет пути домой', correct: false },
        { id: 'c', text: 'Чёрная Пантера', correct: false },
        { id: 'd', text: 'Железный человек', correct: false }
      ],
      timer: 20, points: 1000,
      hint: 'Финальная битва с Thanos — один из самых эпичных моментов.'
    },
    {
      id: 'dq7', type: 'choice', category: 'География',
      text: 'Какая страна имеет форму сапога на карте?',
      answers: [
        { id: 'a', text: 'Испания', correct: false },
        { id: 'b', text: 'Греция', correct: false },
        { id: 'c', text: 'Италия', correct: true },
        { id: 'd', text: 'Португалия', correct: false }
      ],
      timer: 20, points: 1000,
      hint: 'Рим — столица этой страны.'
    },
    {
      id: 'dq8', type: 'choice', category: 'Спорт',
      text: 'Сколько игроков одной команды на поле в футболе?',
      answers: [
        { id: 'a', text: '9', correct: false },
        { id: 'b', text: '10', correct: false },
        { id: 'c', text: '11', correct: true },
        { id: 'd', text: '12', correct: false }
      ],
      timer: 20, points: 1000,
      hint: 'Включая вратаря.'
    },
    {
      id: 'dq9', type: 'choice', category: 'Биология',
      text: 'Какой орган человека отвечает за фильтрацию крови?',
      answers: [
        { id: 'a', text: 'Печень', correct: false },
        { id: 'b', text: 'Сердце', correct: false },
        { id: 'c', text: 'Почки', correct: true },
        { id: 'd', text: 'Лёгкие', correct: false }
      ],
      timer: 20, points: 1000,
      hint: 'У человека их обычно две.'
    },
    {
      id: 'dq10', type: 'choice', category: 'Соцсети',
      text: 'На какой платформе популярны короткие видео с хештегом #fyp?',
      answers: [
        { id: 'a', text: 'Instagram', correct: false },
        { id: 'b', text: 'TikTok', correct: true },
        { id: 'c', text: 'YouTube', correct: false },
        { id: 'd', text: 'Snapchat', correct: false }
      ],
      timer: 20, points: 1000,
      hint: 'For You Page — лента рекомендаций.'
    }
  ];
}

/** @returns {import('./utils.js').Quiz} */
export function getDefaultQuiz() {
  return { title: 'Быстрая викторина', questions: getDefaultQuestions() };
}
