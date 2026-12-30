// The blog (views/Blog.jsx): short reads on training, each built around one exercise from the
// library. Posts are written here, in the app, so they ship with the build and work offline; this
// is the part that moves to a database or a CMS later.
//
// A post names its exercise by catalogue id (`exId`), which is how the page links to the
// exercise's own sheet. Text is English only for now.

export interface BlogSection { h: string; p?: string[]; list?: string[] }
export interface BlogPost {
  slug: string
  title: string
  /** The catalogue exercise the post is about (catalogue/exercises/<id>.json). */
  exId: string
  /** The day it was published, ISO. */
  date: string
  summary: string
  sections: BlogSection[]
}

export const POSTS: BlogPost[] = [
  {
    slug: 'bench-press-setup',
    title: 'The bench press is won before the bar moves',
    exId: '0025',
    date: '2026-12-28',
    summary: 'Most stalled bench presses are a setup problem, not a strength problem. Five things to fix before you add a single plate.',
    sections: [
      { h: 'Why the setup matters', p: [
        'The bench press looks simple: lie down, lower the bar, push it back up. That is exactly why people skip the part that makes it work. A loose setup leaks force at the shoulders, the back and the feet, and you feel it as a bar that drifts and a sticking point a few inches off the chest.',
        'A tight setup turns your whole body into the platform you press from. It is also the single biggest thing you can do for your shoulders.',
      ] },
      { h: 'The five-point setup', list: [
        'Eyes under the bar. If you start too far back you will hit the hooks, too far forward and the unrack pulls your shoulders out of place.',
        'Shoulder blades back and down, as if you were trying to tuck them into your back pockets. Keep them there for the whole set.',
        'A small arch in the upper back. You are not trying to shorten the lift, you are giving your shoulders a stable shelf.',
        'Feet flat and planted, pushing the floor away. Your legs are not resting, they hold you still.',
        'Grip just outside shoulder width, wrists stacked over elbows when the bar is on your chest.',
      ] },
      { h: 'The rep itself', p: [
        'Lower the bar under control to the lower chest, around the line of the sternum, with the elbows at roughly 45 to 70 degrees from your sides. Flaring them straight out is the classic way to irritate a shoulder.',
        'Pause for a breath if you can, then press back and up toward your face. The bar path is a slight diagonal, not a straight vertical line.',
      ] },
      { h: 'Common mistakes', list: [
        'Bouncing the bar off the chest. It hides weakness at the bottom, which is where you need the strength.',
        'Hips leaving the bench. If they lift, the weight is too heavy for today.',
        'Losing the shoulder blades halfway through the set. Reset between reps if you have to.',
      ] },
      { h: 'How to program it', p: [
        'Two bench sessions a week suits most people: one heavier day of 3 to 5 sets of 4 to 6 reps, one lighter day of 3 sets of 8 to 12. Add weight when you hit the top of the rep range on every set with a rep or two left in the tank.',
        'Always bench with a spotter or safety arms when the weight is challenging. There is no prize for getting pinned.',
      ] },
    ],
  },
  {
    slug: 'deadlift-back-friendly',
    title: 'How to deadlift without your back complaining',
    exId: '0032',
    date: '2026-12-21',
    summary: 'The deadlift has a scary reputation it does not deserve. Learn the hinge, keep the bar close, and it becomes the most useful lift you do.',
    sections: [
      { h: 'It is a hinge, not a squat', p: [
        'Almost every bad deadlift starts with treating it like a squat with the bar on the floor. The deadlift is a hip hinge: your hips travel back, your shins stay close to vertical, and your back stays in the same shape from the floor to lockout.',
        'A good test is to stand a foot in front of a wall and push your hips back until they touch it, knees soft, chest proud. That reach backward is the movement.',
      ] },
      { h: 'Setting up', list: [
        'Stand with the bar over the middle of your foot, about an inch from your shins.',
        'Hinge down and grip the bar just outside your legs without moving it.',
        'Bring your shins to the bar, then lift your chest until your back is flat and tight.',
        'Take the slack out: pull up gently until you feel the bar press into the plates and your arms go long.',
        'Breathe in, brace as if someone were about to poke your stomach, and push the floor away.',
      ] },
      { h: 'Keep the bar close', p: [
        'The bar should stay in contact with your legs the whole way up. Every inch it drifts forward multiplies the load on your lower back. Think of dragging it up your shins and thighs, and wear long socks if you like your skin.',
        'Finish by standing tall with your glutes squeezed. Do not lean back at the top, there is nothing to gain there.',
      ] },
      { h: 'Common mistakes', list: [
        'Yanking the bar off the floor. A jerk at the start is how backs round.',
        'Hips shooting up first, which turns the lift into a stiff-legged pull.',
        'Looking up at the mirror. Keep your neck in line with your spine.',
      ] },
      { h: 'How to program it', p: [
        'The deadlift is tiring in a way few lifts are, so less is more. Once a week, 2 to 4 sets of 3 to 6 reps, is plenty for most people. Reset each rep from a dead stop on the floor rather than bouncing.',
        'If your grip gives out before your legs and back do, use a mixed grip or straps on your heaviest sets and train your grip separately.',
      ] },
    ],
  },
  {
    slug: 'squat-depth',
    title: 'Squat depth: how low you actually need to go',
    exId: '0043',
    date: '2026-12-14',
    summary: 'Depth is the most argued-about detail in the gym. Here is what a full squat gives you, how to find your own stance, and how to get lower safely.',
    sections: [
      { h: 'What depth buys you', p: [
        'A squat where the hip crease drops below the top of the knee trains the glutes and the inner thighs through a longer range and builds strength you can use out of the bottom of any movement. Half squats let you load more weight, but most of that weight is flattering rather than useful.',
        'That said, the right depth is the deepest position you can reach with your heels down and your lower back holding its shape. For some people that is well below parallel, for others it is right at it.',
      ] },
      { h: 'Find your stance', list: [
        'Start with your feet about shoulder width apart and your toes turned out 15 to 30 degrees.',
        'Sit down between your hips, not back behind them, and let your knees travel out over your toes.',
        'If your heels lift, widen your stance a little or turn your toes out more before you blame your ankles.',
        'Film a set from the side. What depth feels like and what it looks like are rarely the same.',
      ] },
      { h: 'The rep', p: [
        'Set the bar across your upper back, pull your elbows under it and take a big breath into your stomach before you descend. Go down at a controlled pace, keep your knees tracking over your toes, and drive up by pushing the floor apart.',
        'Your chest and hips should rise together. If your hips come up first, the weight is steering you rather than the other way round.',
      ] },
      { h: 'Getting lower', list: [
        'Goblet squats with a pause at the bottom teach the position better than any stretch.',
        'A small heel lift, from weightlifting shoes or thin plates, helps stiff ankles straight away.',
        'Spend a minute a day sitting in a deep bodyweight squat, holding on to something if you need to.',
      ] },
      { h: 'How to program it', p: [
        'Squat twice a week if you can: one day of 3 to 5 sets of 5 reps, one day of 3 sets of 8 to 10 with less weight and a focus on depth. Add a little weight each week while every rep still looks the same.',
        'Squat inside a rack with the safety bars set just below your lowest position, so a missed rep is an inconvenience and nothing more.',
      ] },
    ],
  },
  {
    slug: 'first-pull-up',
    title: 'From zero to your first pull-up',
    exId: '0652',
    date: '2026-12-07',
    summary: 'The pull-up is the lift people most want and most avoid. A simple four-stage plan gets nearly anyone there.',
    sections: [
      { h: 'Why it is hard', p: [
        'A pull-up asks you to lift your whole body with muscles most people rarely train hard: the lats, the upper back and the grip. It is also unforgiving. You either get your chin over the bar or you do not, with no lighter plate to reach for.',
        'The answer is to make the movement easier rather than swap it for something else, and to practise it often.',
      ] },
      { h: 'The four stages', list: [
        'Dead hangs. Hang from the bar with straight arms and work up to 30 seconds. This builds grip and gets your shoulders used to the position.',
        'Scapular pulls. From a hang, pull your shoulder blades down without bending your arms, hold a second, relax. Sets of 8 to 10.',
        'Negatives. Jump or step to the top with your chin over the bar, then lower yourself as slowly as you can, aiming for 5 seconds. Sets of 3 to 5.',
        'Band-assisted pull-ups. Loop a band over the bar and under a knee or foot, and use a lighter band as the reps come more easily.',
      ] },
      { h: 'What a good rep looks like', p: [
        'Start from a full hang, hands just outside shoulder width, palms facing away. Pull your shoulder blades down first, then drive your elbows toward your hips until your chin clears the bar. Lower all the way back to straight arms.',
        'Keep your legs still. Kicking and swinging gets you over the bar today and keeps you from getting stronger tomorrow.',
      ] },
      { h: 'Common mistakes', list: [
        'Half reps that never reach a full hang at the bottom.',
        'Craning the neck to get the chin over instead of pulling higher.',
        'Training to failure every session. Stop a rep short and you can practise more often.',
      ] },
      { h: 'How to program it', p: [
        'Practise three times a week. Do your current stage for 3 to 4 sets, and finish with rows or lat pulldowns for extra pulling volume. Most people who stay consistent get their first clean rep in 6 to 12 weeks.',
        'After the first one, add reps slowly: several sets of one or two beat one all-out attempt.',
      ] },
    ],
  },
  {
    slug: 'hip-thrust-glutes',
    title: 'The hip thrust: the best glute builder in the gym',
    exId: '1060',
    date: '2026-11-30',
    summary: 'Squats and deadlifts train the glutes. The hip thrust trains them hardest where those lifts go easy, at full hip extension.',
    sections: [
      { h: 'Why it works', p: [
        'In a squat the glutes work hardest at the bottom and get an easy ride at the top. The hip thrust turns that around: the hardest point is the top, with the hips fully extended and the glutes fully shortened. Train both and you cover the whole range.',
        'It is also kind to the lower back and easy to learn, which makes it a good first heavy lift for a lot of people.',
      ] },
      { h: 'Setting up', list: [
        'Sit on the floor with your upper back against the long side of a bench, the edge just under your shoulder blades.',
        'Roll a padded barbell over your legs until it sits in the crease of your hips.',
        'Plant your feet flat about hip width apart, close enough that your shins are vertical at the top of the rep.',
        'Tuck your chin slightly and keep your eyes forward, not up at the ceiling.',
      ] },
      { h: 'The rep', p: [
        'Drive through your heels and lift your hips until your thighs and torso form a straight line. Squeeze your glutes hard for a full second at the top, then lower under control until the plates nearly touch the floor.',
        'Your ribs should stay down the whole time. If your lower back arches to finish the rep, you have gone past the glutes and into the spine.',
      ] },
      { h: 'Common mistakes', list: [
        'Feet too far away, which hands the work to the hamstrings.',
        'Feet too close, which hands it to the quads.',
        'Rushing the top. The pause is the exercise.',
        'Skipping the bar pad. Discomfort at the hips is the main reason people stop loading this lift.',
      ] },
      { h: 'How to program it', p: [
        'The glutes recover quickly and respond well to volume. Two sessions a week of 3 to 4 sets of 8 to 12 reps works well, with one heavier set of 5 to 6 now and then.',
        'No barbell handy? A single-leg hip thrust with bodyweight, or a dumbbell across the hips, is a real workout on its own.',
      ] },
    ],
  },
]

/** Newest first. */
export const posts = (): BlogPost[] => [...POSTS].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
export const postBySlug = (slug: string | undefined): BlogPost | null => POSTS.find(p => p.slug === slug) || null
/** Roughly how long a post takes to read, in minutes, at 220 words a minute. */
export function readMinutes(p: BlogPost): number {
  const words = [p.summary, ...p.sections.flatMap(s => [s.h, ...(s.p || []), ...(s.list || [])])].join(' ').split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 220))
}
