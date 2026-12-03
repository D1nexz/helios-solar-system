export interface MoonData {
  id: string
  name: string
  radius: number
  distance: number
  periodDays: number
  color: string
  texture?: string
  inclination?: number
}

export interface RingData {
  inner: number
  outer: number
  color: string
  opacity: number
}

export interface PlanetData {
  id: string
  name: string
  nameEn: string
  type: string
  radius: number
  orbitRadius: number
  eccentricity: number
  inclination: number
  node: number
  perihelion: number
  phase: number
  periodDays: number
  rotationSpeed: number
  axialTilt: number
  texture: string
  nightTexture?: string
  cloudsTexture?: string
  normalTexture?: string
  atmosphere?: { color: string; intensity: number; power?: number }
  ring?: RingData
  color: string
  description: string
  facts: { label: string; value: string }[]
  moons: MoonData[]
}

export const SUN = {
  id: 'sun',
  name: 'Солнце',
  nameEn: 'Sol',
  type: 'Жёлтый карлик G2V',
  radius: 10,
  color: '#ffb347',
  description:
    'Звезда, удерживающая всю систему. В её ядре каждую секунду 600 млн тонн водорода превращаются в гелий, а свет добирается до Земли за 8 минут 20 секунд.',
  facts: [
    { label: 'Диаметр', value: '1 392 700 км' },
    { label: 'Масса', value: '333 000 масс Земли' },
    { label: 'Температура', value: '5 772 K' },
    { label: 'Возраст', value: '4,6 млрд лет' },
  ],
}

export const PLANETS: PlanetData[] = [
  {
    id: 'mercury',
    name: 'Меркурий',
    nameEn: 'Mercury',
    type: 'Земная группа',
    radius: 0.82,
    orbitRadius: 28,
    eccentricity: 0.2056,
    inclination: 7.0,
    node: 48,
    perihelion: 29,
    phase: 0.35,
    periodDays: 88,
    rotationSpeed: 0.05,
    axialTilt: 0.03,
    texture: '/textures/2k_mercury.jpg',
    color: '#9c8f85',
    description:
      'Самая маленькая и быстрая планета. День здесь длится 176 земных суток, а перепад температур — от +430 °C до −180 °C. Поверхность испещрена кратерами, как у Луны.',
    facts: [
      { label: 'Диаметр', value: '4 879 км' },
      { label: 'Сутки', value: '58,6 земных суток' },
      { label: 'Год', value: '88 суток' },
      { label: 'Гравитация', value: '3,7 м/с²' },
      { label: 'Температура', value: '−180…+430 °C' },
      { label: 'Луны', value: '0' },
    ],
    moons: [],
  },
  {
    id: 'venus',
    name: 'Венера',
    nameEn: 'Venus',
    type: 'Земная группа',
    radius: 1.25,
    orbitRadius: 40,
    eccentricity: 0.0068,
    inclination: 3.4,
    node: 76,
    perihelion: 55,
    phase: 1.9,
    periodDays: 224.7,
    rotationSpeed: -0.03,
    axialTilt: 177.4,
    texture: '/textures/2k_venus_surface.jpg',
    atmosphere: { color: '#ffd9a0', intensity: 1.15, power: 2.2 },
    color: '#e8cda2',
    description:
      'Сестра Земли по размеру и её антипод по климату. Плотная CO₂-атмосфера создаёт парниковый эффект в +465 °C, а облака серной кислоты вращаются быстрее самой планеты.',
    facts: [
      { label: 'Диаметр', value: '12 104 км' },
      { label: 'Сутки', value: '243 земных суток' },
      { label: 'Год', value: '225 суток' },
      { label: 'Гравитация', value: '8,9 м/с²' },
      { label: 'Температура', value: '+465 °C' },
      { label: 'Луны', value: '0' },
    ],
    moons: [],
  },
  {
    id: 'earth',
    name: 'Земля',
    nameEn: 'Earth',
    type: 'Земная группа',
    radius: 1.5,
    orbitRadius: 52,
    eccentricity: 0.0167,
    inclination: 0,
    node: 0,
    perihelion: 102,
    phase: 3.4,
    periodDays: 365.25,
    rotationSpeed: 0.12,
    axialTilt: 23.4,
    texture: '/textures/4k_earth_daymap.jpg',
    nightTexture: '/textures/2k_earth_nightmap.jpg',
    cloudsTexture: '/textures/2k_earth_clouds.jpg',
    normalTexture: '/textures/earth_normal_2048.jpg',
    atmosphere: { color: '#4da6ff', intensity: 1.05, power: 3.1 },
    color: '#3f7fd6',
    description:
      'Единственный известный мир с жидкой водой на поверхности и жизнью. 71 % поверхности — океаны, а магнитосфера и атмосфера защищают биосферу от солнечного ветра. Нажмите на любую точку планеты, чтобы узнать, что там находится.',
    facts: [
      { label: 'Диаметр', value: '12 742 км' },
      { label: 'Сутки', value: '23 ч 56 мин' },
      { label: 'Год', value: '365,25 суток' },
      { label: 'Гравитация', value: '9,81 м/с²' },
      { label: 'Температура', value: '−89…+58 °C' },
      { label: 'Луны', value: '1' },
    ],
    moons: [
      {
        id: 'moon',
        name: 'Луна',
        radius: 0.25,
        distance: 2.1,
        periodDays: 27.3,
        color: '#b9b6ae',
        texture: '/textures/2k_moon.jpg',
      },
    ],
  },
  {
    id: 'mars',
    name: 'Марс',
    nameEn: 'Mars',
    type: 'Земная группа',
    radius: 1.05,
    orbitRadius: 66,
    eccentricity: 0.0934,
    inclination: 1.85,
    node: 49,
    perihelion: 286,
    phase: 5.1,
    periodDays: 687,
    rotationSpeed: 0.13,
    axialTilt: 25.2,
    texture: '/textures/4k_mars.jpg',
    atmosphere: { color: '#ff9d6b', intensity: 0.75, power: 3.0 },
    color: '#c1440e',
    description:
      'Красная планета обязана своим цветом оксиду железа в грунте. Здесь находятся крупнейший вулкан системы Олимп (21 км) и каньон Маринер длиной 4 000 км. Под полярными шапками — замёрзшая вода.',
    facts: [
      { label: 'Диаметр', value: '6 779 км' },
      { label: 'Сутки', value: '24 ч 37 мин' },
      { label: 'Год', value: '687 суток' },
      { label: 'Гравитация', value: '3,72 м/с²' },
      { label: 'Температура', value: '−125…+20 °C' },
      { label: 'Луны', value: '2' },
    ],
    moons: [
      {
        id: 'phobos',
        name: 'Фобос',
        radius: 0.1,
        distance: 1.55,
        periodDays: 0.319,
        color: '#8d7f72',
      },
      {
        id: 'deimos',
        name: 'Деймос',
        radius: 0.075,
        distance: 2.15,
        periodDays: 1.263,
        color: '#9a8b7c',
      },
    ],
  },
  {
    id: 'jupiter',
    name: 'Юпитер',
    nameEn: 'Jupiter',
    type: 'Газовый гигант',
    radius: 4.4,
    orbitRadius: 88,
    eccentricity: 0.0489,
    inclination: 1.3,
    node: 100,
    perihelion: 274,
    phase: 0.2,
    periodDays: 4333,
    rotationSpeed: 0.28,
    axialTilt: 3.1,
    texture: '/textures/4k_jupiter.jpg',
    atmosphere: { color: '#ffd8a8', intensity: 0.55, power: 3.4 },
    color: '#d8b48b',
    description:
      'Гигант в 2,5 раза массивнее всех остальных планет вместе взятых. Большое Красное Пятно — шторм больше Земли, бушующий уже несколько столетий. Имеет 95 подтверждённых лун.',
    facts: [
      { label: 'Диаметр', value: '139 820 км' },
      { label: 'Сутки', value: '9 ч 56 мин' },
      { label: 'Год', value: '11,9 лет' },
      { label: 'Гравитация', value: '24,8 м/с²' },
      { label: 'Температура', value: '−145 °C (облака)' },
      { label: 'Луны', value: '95' },
    ],
    moons: [
      { id: 'io', name: 'Ио', radius: 0.3, distance: 4.6, periodDays: 1.77, color: '#e8d27a' },
      { id: 'europa', name: 'Европа', radius: 0.26, distance: 5.4, periodDays: 3.55, color: '#d8cbb8' },
      { id: 'ganymede', name: 'Ганимед', radius: 0.38, distance: 6.4, periodDays: 7.15, color: '#a89880' },
      { id: 'callisto', name: 'Каллисто', radius: 0.35, distance: 7.6, periodDays: 16.69, color: '#8b7d6b' },
    ],
  },
  {
    id: 'saturn',
    name: 'Сатурн',
    nameEn: 'Saturn',
    type: 'Газовый гигант',
    radius: 3.7,
    orbitRadius: 112,
    eccentricity: 0.0565,
    inclination: 2.49,
    node: 113,
    perihelion: 339,
    phase: 4.4,
    periodDays: 10759,
    rotationSpeed: 0.24,
    axialTilt: 26.7,
    texture: '/textures/4k_saturn.jpg',
    atmosphere: { color: '#ffe2b0', intensity: 0.5, power: 3.2 },
    ring: { inner: 4.6, outer: 8.3, color: '#d8c8a8', opacity: 0.95 },
    color: '#e3d3a8',
    description:
      'Планета с самой эффектной системой колец: миллиарды ледяных частиц шириной от песчинок до домов. Средняя плотность Сатурна меньше воды — он бы плавал в океане. 146 известных лун.',
    facts: [
      { label: 'Диаметр', value: '116 460 км' },
      { label: 'Сутки', value: '10 ч 42 мин' },
      { label: 'Год', value: '29,5 лет' },
      { label: 'Гравитация', value: '10,4 м/с²' },
      { label: 'Температура', value: '−178 °C' },
      { label: 'Луны', value: '146' },
    ],
    moons: [
      { id: 'enceladus', name: 'Энцелад', radius: 0.16, distance: 6.0, periodDays: 1.37, color: '#eef2f5' },
      { id: 'rhea', name: 'Рея', radius: 0.2, distance: 7.0, periodDays: 4.52, color: '#cfcfcf' },
      { id: 'titan', name: 'Титан', radius: 0.36, distance: 8.4, periodDays: 15.95, color: '#e0b070' },
    ],
  },
  {
    id: 'uranus',
    name: 'Уран',
    nameEn: 'Uranus',
    type: 'Ледяной гигант',
    radius: 2.5,
    orbitRadius: 134,
    eccentricity: 0.0457,
    inclination: 0.77,
    node: 74,
    perihelion: 97,
    phase: 2.4,
    periodDays: 30687,
    rotationSpeed: -0.16,
    axialTilt: 97.8,
    texture: '/textures/2k_uranus.jpg',
    atmosphere: { color: '#9fe8ee', intensity: 0.9, power: 2.8 },
    ring: { inner: 3.1, outer: 3.9, color: '#8fa9b5', opacity: 0.3 },
    color: '#9fe8ee',
    description:
      'Ледяной гигант, «лежащий на боку»: ось наклонена на 98°, поэтому полюса по 42 года находятся то на свету, то в тени. Метан в атмосфере даёт бирюзовый оттенок.',
    facts: [
      { label: 'Диаметр', value: '50 724 км' },
      { label: 'Сутки', value: '17 ч 14 мин' },
      { label: 'Год', value: '84 года' },
      { label: 'Гравитация', value: '8,7 м/с²' },
      { label: 'Температура', value: '−224 °C' },
      { label: 'Луны', value: '28' },
    ],
    moons: [
      { id: 'titania', name: 'Титания', radius: 0.18, distance: 3.4, periodDays: 8.7, color: '#b8b0a8' },
      { id: 'oberon', name: 'Оберон', radius: 0.17, distance: 4.2, periodDays: 13.46, color: '#a89f96' },
    ],
  },
  {
    id: 'neptune',
    name: 'Нептун',
    nameEn: 'Neptune',
    type: 'Ледяной гигант',
    radius: 2.4,
    orbitRadius: 152,
    eccentricity: 0.0113,
    inclination: 1.77,
    node: 131,
    perihelion: 273,
    phase: 5.8,
    periodDays: 60190,
    rotationSpeed: 0.15,
    axialTilt: 28.3,
    texture: '/textures/2k_neptune.jpg',
    atmosphere: { color: '#5b8cff', intensity: 1.0, power: 2.8 },
    color: '#3f6fd6',
    description:
      'Самый далёкий мир системы, найденный «на кончике пера» по расчётам. Ветры здесь разгоняются до 2 100 км/ч — сильнейшие в Солнечной системе. Один год длится 165 земных лет.',
    facts: [
      { label: 'Диаметр', value: '49 244 км' },
      { label: 'Сутки', value: '16 ч 6 мин' },
      { label: 'Год', value: '165 лет' },
      { label: 'Гравитация', value: '11,2 м/с²' },
      { label: 'Температура', value: '−214 °C' },
      { label: 'Луны', value: '16' },
    ],
    moons: [
      { id: 'triton', name: 'Тритон', radius: 0.22, distance: 3.3, periodDays: -5.88, color: '#cfc8bf' },
    ],
  },
]

export const PLANET_BY_ID = Object.fromEntries(PLANETS.map((p) => [p.id, p])) as Record<string, PlanetData>
