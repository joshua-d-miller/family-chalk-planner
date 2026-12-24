/*
===============================================================================
 Family Chalk Planner | Shared | jokes.ts
===============================================================================
 Version:   1.7.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-23
 Updated:   2026-12-23

 Purpose:
     😄 The joke or question of the day, for the Notes column: a joke one
     day, a question for the family the next. Written for the board,
     kid-safe, shipped with it (nothing is fetched). The Spanish jokes are
     their own (a pun doesn't translate); each question is in both.

 Used by:
     web/src/board/JokePage.tsx
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.7.0     2026-12-23   joshua    New file.
                        claude
===============================================================================
*/

// [the question, its answer]
export const JOKES: Record<'en' | 'es', [string, string][]> = {
  en: [
    ['Why did the cookie go to the doctor?', 'It felt crummy.'],
    ['What do you call a bear with no teeth?', 'A gummy bear.'],
    ['Why don’t eggs tell jokes?', 'They’d crack each other up.'],
    ['What has hands but can’t clap?', 'A clock.'],
    ['Why did the bicycle fall over?', 'It was two tired.'],
    ['What do you call a sleeping dinosaur?', 'A dino-snore.'],
    ['Why was the math book sad?', 'It had too many problems.'],
    ['What do you call cheese that isn’t yours?', 'Nacho cheese.'],
    ['What did the ocean say to the beach?', 'Nothing, it just waved.'],
    ['What do you call a fish with no eyes?', 'A fsh.'],
    ['Why did the scarecrow win a prize?', 'He was outstanding in his field.'],
    ['What kind of tree fits in your hand?', 'A palm tree.'],
    ['What do you call a pig that does karate?', 'A pork chop.'],
    ['Why do bees have sticky hair?', 'They use honeycombs.'],
    ['What did one plate say to the other?', 'Dinner’s on me.'],
    ['Why did the banana go to the doctor?', 'It wasn’t peeling well.'],
    ['What’s a cat’s favorite color?', 'Purr-ple.'],
    ['What do you call a dog magician?', 'A labracadabrador.'],
    ['How does the moon cut its hair?', 'Eclipse it.'],
    ['Why are ghosts bad at telling lies?', 'You can see right through them.'],
    ['What do you call a train carrying bubblegum?', 'A chew-chew train.'],
    ['Where do cows go for fun?', 'The moo-vies.'],
    ['What did the big flower say to the little flower?', 'Hi, bud!'],
    ['What did the zero say to the eight?', 'Nice belt!'],
    ['Why did the kid bring a ladder to school?', 'To go to high school.'],
    ['What do you call a snowman in summer?', 'A puddle.'],
    ['Why can’t a nose be 12 inches long?', 'Then it would be a foot.'],
    ['What do elves learn in school?', 'The elf-abet.'],
    ['What falls in winter but never gets hurt?', 'Snow.'],
    ['What has to be broken before you can use it?', 'An egg.']
  ],
  es: [
    ['¿Qué le dijo un pez a otro?', 'Nada, nada.'],
    ['¿Qué le dice una iguana a su hermana gemela?', '¡Somos iguanitas!'],
    ['¿Por qué estaba triste el libro de matemáticas?', 'Porque tenía muchos problemas.'],
    ['¿Qué le dijo el semáforo al coche?', 'No me mires, que me estoy cambiando.'],
    ['¿Qué le dijo la luna al sol?', '¡Tan grande y no te dejan salir de noche!'],
    ['¿Qué hace una abeja en el gimnasio?', '¡Zumba!'],
    ['¿Qué le dijo un techo a otro?', 'Techo de menos.'],
    ['¿Cuál es el animal más antiguo?', 'La cebra, porque está en blanco y negro.'],
    ['¿Qué le dijo el 0 al 8?', '¡Qué bonito cinturón!'],
    ['¿Por qué las focas miran siempre hacia arriba?', '¡Porque ahí están los focos!'],
    ['¿Qué le dice un gusano a otro?', 'Voy a dar una vuelta a la manzana.'],
    ['¿Qué le dijo una impresora a otra?', '¿Esa hoja es tuya o es impresión mía?'],
    ['¿Qué le dijo una pared a otra?', 'Nos vemos en la esquina.'],
    ['¿Por qué el tomate no toma café?', 'Porque toma-te.'],
    ['¿Qué hace un perro con un taladro?', 'Taladrando.'],
    ['¿Cuál es el baile favorito del tomate?', 'La salsa.'],
    ['¿Qué le dijo el 1 al 10?', 'Para ser como yo, tienes que ser sincero.'],
    ['¿Por qué el esqueleto no fue a la fiesta?', 'Porque no tenía cuerpo para ir.'],
    ['¿Qué es un punto verde en una esquina?', 'Un guisante castigado.'],
    ['¿Qué le dijo el café al azúcar?', 'Sin ti, mi vida es amarga.'],
    ['¿Dónde cuelga Supermán su supercapa?', 'En el superchero.'],
    ['¿Qué le dijo un jardinero a otro?', 'Disfrutemos mientras podamos.'],
    ['¿Qué tiene dientes y no muerde?', 'El peine.'],
    ['¿Qué sube y baja pero no se mueve?', 'La escalera.'],
    ['¿Qué se rompe al decir su nombre?', 'El silencio.']
  ]
};

// [English, Spanish]: for the whole family, about anything
export const QUESTIONS: [string, string][] = [
  [
    'If you could have any animal as a pet, what would it be?',
    'Si pudieras tener cualquier animal de mascota, ¿cuál sería?'
  ],
  ['What would you name a pet dragon?', '¿Cómo llamarías a un dragón mascota?'],
  ['If you could fly for one day, where would you go?', 'Si pudieras volar un día, ¿adónde irías?'],
  ['What’s the best thing that happened this week?', '¿Qué es lo mejor que pasó esta semana?'],
  ['What new ice cream flavor would you invent?', '¿Qué sabor de helado nuevo inventarías?'],
  ['What would you do if you were invisible for an hour?', '¿Qué harías si fueras invisible por una hora?'],
  ['Which superpower would you pick?', '¿Qué superpoder elegirías?'],
  ['What always makes you laugh?', '¿Qué es lo que siempre te hace reír?'],
  [
    'If our family had a theme song, what would it be called?',
    'Si nuestra familia tuviera una canción, ¿cómo se llamaría?'
  ],
  ['What would you cook if you were the chef tonight?', '¿Qué cocinarías si fueras el chef esta noche?'],
  ['If you could talk to one animal, which one?', 'Si pudieras hablar con un animal, ¿con cuál?'],
  ['What’s one thing you want to learn this year?', '¿Qué es algo que quieres aprender este año?'],
  ['Would you rather live in a treehouse or a castle?', '¿Preferirías vivir en una casa del árbol o en un castillo?'],
  ['Breathe underwater, or talk to birds?', '¿Respirar bajo el agua, o hablar con los pájaros?'],
  ['What did you do today that you’re proud of?', '¿Qué hiciste hoy que te dio orgullo?'],
  ['What new rule would you make for our house?', '¿Qué regla nueva inventarías para la casa?'],
  ['What do you like best about this time of year?', '¿Qué es lo que más te gusta de esta época del año?'],
  ['If you had a robot, what job would you give it?', 'Si tuvieras un robot, ¿qué trabajo le darías?'],
  ['What’s the best name for a goldfish?', '¿Cuál es el mejor nombre para un pez dorado?'],
  ['Who would you like to thank, and why?', '¿A quién te gustaría darle las gracias, y por qué?'],
  ['What’s the silliest thing you can think of?', '¿Qué es lo más chistoso que se te ocurre?'],
  [
    'If you found a door in the backyard, where would it go?',
    'Si encontraras una puerta en el jardín, ¿adónde llevaría?'
  ],
  ['What would you put in a time capsule?', '¿Qué pondrías en una cápsula del tiempo?'],
  ['What’s your favorite sound?', '¿Cuál es tu sonido favorito?'],
  ['If animals could talk, which would be the funniest?', 'Si los animales hablaran, ¿cuál sería el más gracioso?'],
  ['What would a perfect Saturday look like?', '¿Cómo sería un sábado perfecto?'],
  ['What kind thing could you do for someone tomorrow?', '¿Qué cosa amable podrías hacer mañana por alguien?'],
  ['Which storybook character would you have dinner with?', '¿Con qué personaje de un cuento cenarías?'],
  [
    'If you could change your size for a day, what size would you be?',
    'Si pudieras cambiar de tamaño por un día, ¿de qué tamaño serías?'
  ],
  ['What would you build with a mountain of blocks?', '¿Qué construirías con una montaña de bloques?']
];

// today's: a joke on even days, a question on odd ones (counted from 2000-01-01, so every screen agrees)
export function ofTheDay(day: string, lang: string): { kind: 'joke' | 'question'; text: string; answer?: string } {
  const n = Math.round((Date.parse(day + 'T12:00:00Z') - Date.parse('2000-01-01T12:00:00Z')) / 864e5);
  const es = lang === 'es';
  const half = Math.floor(n / 2);
  if (n % 2 === 0) {
    const list = JOKES[es ? 'es' : 'en'];
    const [text, answer] = list[half % list.length];
    return { kind: 'joke', text, answer };
  }
  return { kind: 'question', text: QUESTIONS[half % QUESTIONS.length][es ? 1 : 0] };
}
