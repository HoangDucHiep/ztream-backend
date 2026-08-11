import { Prisma, PrismaClient } from '@/prisma/generated';
import { BadRequestException, Logger } from '@nestjs/common';
import { hash } from 'argon2';

const prisma = new PrismaClient({
  transactionOptions: {
    maxWait: 10000,
    timeout: 20000,
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  },
});

async function main() {
  try {
    Logger.log('Start filling the database');

    await prisma.$transaction([
      prisma.user.deleteMany(),
      prisma.socialLink.deleteMany(),
      prisma.stream.deleteMany(),
      prisma.category.deleteMany(),
    ]);

    const categoriesData = [
      {
        title: 'Minecraft',
        slug: 'minecraft',
        description:
          'Immerse yourself in the boundless world of creativity and adventure in Minecraft! This category is dedicated to the most popular sandbox game, where you can build, explore, and survive in unique worlds. Follow streams, get inspired by creative builds, participate in collaborative projects, and share your achievements. Join the community where imagination knows no bounds, and discover the crazy possibilities that Minecraft offers!',
        thumbnailUrl: '/categories/minecraft.webp',
      },
      {
        title: 'Grand Theft Auto V',
        slug: 'grand-theft-auto-v',
        description:
          'Welcome to the criminal world of Los Santos! This category is dedicated to one of the most popular open-world games, where you can freely explore, complete missions, and enjoy crazy adventures. Follow streams, join thrilling races and heists, discuss strategies, and share your unique moments from the game. Become part of the community where everyone can find something to do — from street racing to creating your own stories within GTA V!',
        thumbnailUrl: '/categories/grand-theft-auto-v.webp',
      },
      {
        title: 'Rust',
        slug: 'rust',
        description:
          'Welcome to the harsh and captivating world of Rust! This category is dedicated to one of the most popular survival games, where strategy and skills play a key role. Follow streams, watch base building, thrilling battles, and resource captures. Share your tactics, discuss updates, and find like-minded players ready to challenge this brutal world. Join us to learn how to survive and thrive under fierce competition!',
        thumbnailUrl: '/categories/rust.webp',
      },
      {
        title: 'Cyberpunk 2077',
        slug: 'cyberpunk-2077',
        description:
          'Welcome to the dark and thrilling world of Night City! This category is dedicated to Cyberpunk 2077, where you can immerse yourself in a future full of technology, adventures, and tough choices. Follow streams, discuss quests and storylines, and share your tactics and experiences in this unique RPG. Join the community where everyone can explore the cyberpunk world and uncover its secrets, becoming part of this incredible story!',
        thumbnailUrl: '/categories/cyberpunk-2077.webp',
      },
      {
        title: 'Just Chatting',
        slug: 'just-chatting',
        description:
          'Dive into the world of live discussions and chatting! This category offers you a unique opportunity to exchange opinions, participate in engaging conversations, and find like-minded people. Share your thoughts, ask questions, and get answers in real time. Join streams where everyone can express their views and become part of a friendly community!',
        thumbnailUrl: '/categories/just-chatting.webp',
      },
      {
        title: 'Red Dead Redemption 2',
        slug: 'red-dead-redemption-2',
        description:
          'Immerse yourself in the atmosphere of the Wild West with one of the most captivating adventures in gaming history! This category is dedicated to Red Dead Redemption 2, where you can follow epic stories, explore picturesque landscapes, and join exciting streams. Discuss strategies, share moments from the game, and connect with fellow fans who share your passion for this iconic masterpiece. Join us and discover a world full of adventure, freedom, and the spirit of cowboy life!',
        thumbnailUrl: '/categories/red-dead-redemption-2.webp',
      },
      {
        title: 'Learning',
        slug: 'learning',
        description:
          'Expand your knowledge and skills in this category dedicated to learning! Here you will find streams and courses on a wide variety of topics — from art and music to languages and personal productivity. Take part in interactive lessons, ask questions, and get advice from experienced mentors. Learning has become even more accessible and engaging! Join the community of those striving for self‑improvement and open new horizons for your development!',
        thumbnailUrl: '/categories/learning.webp',
      },
      {
        title: 'Fortnite',
        slug: 'fortnite',
        description:
          'Immerse yourself in the vibrant and dynamic world of Fortnite! This category is dedicated to the iconic game where building, strategy, and battles with opponents all come together in one thrilling experience. Follow streams, watch matches featuring top players, and learn unique tactics from them. Share your achievements, discuss new updates, and find teammates for cooperative play. Join our community and become part of the epic battles on Fortnite Island!',
        thumbnailUrl: '/categories/fortnite.webp',
      },
      {
        title: 'Counter-Strike',
        slug: 'counter-strike',
        description:
          'Welcome to the world of intense battles and strategic gameplay! This category is dedicated to the popular game Counter-Strike, where you can watch thrilling matches, learn from top players, and share your tactics. Join streams, discuss the latest updates, and compete with other players. Stay tuned for the most exciting moments and become part of the captivating esports culture!',
        thumbnailUrl: '/categories/counter-strike.webp',
      },
      {
        title: 'Programming',
        slug: 'programming',
        description:
          'Step into the exciting world of code and technology! This category is dedicated to programming, where you can learn, share experiences, and participate in discussions and streams about programming languages, tools, and project development. Join a community where code becomes art and every line is a step toward achievement!',
        thumbnailUrl: '/categories/programming.webp',
      },
      {
        title: 'Dota 2',
        slug: 'dota-2',
        description:
          'Immerse yourself in the world of strategic battles and team gameplay with Dota 2! This category is for all fans of the iconic MOBA, where you can follow exciting matches, study strategies, and share experiences with other players. Join streams, discuss the latest updates and tactics, and find teammates for cooperative play. Discover the thrilling world of heroes, skills, and team fights where every decision can change the course of battle!',
        thumbnailUrl: '/categories/dota-2.webp',
      },
      {
        title: 'Brawl Stars',
        slug: 'brawl-stars',
        description:
          'Immerse yourself in dynamic battles and fast-paced tactics in the world of Brawl Stars! This category is created for all fans of exciting 3v3 fights and epic battles in the "Battle Royale" mode. Here you can watch the best streams, discuss strategies, and develop new tactics for your fighters. Join the player community, stay updated with the latest changes, unlock new characters, and upgrade their abilities. Every battle is a new challenge where teamwork and skill determine the winner!',
        thumbnailUrl: '/categories/brawl-stars.webp',
      },
      {
        title: 'Clash Royale',
        slug: 'clash-royale',
        description:
          'Immerse yourself in the thrilling world of Clash Royale, where strategy and instant decisions determine the outcome of battles! This category is for all fans of card duels, where you can watch exciting tournaments, study successful decks, and share experiences with other players. Join streams, discuss the latest updates and tactics, unlock new cards, and upgrade your favorite ones to the maximum. Explore endless possibilities for creating unique strategies and battle opponents to become the master of the arena!',
        thumbnailUrl: '/categories/clash-royale.webp',
      },
      {
        title: 'Music',
        slug: 'music',
        description:
          'Immerse yourself in the world of music, where every chord and rhythm fills the atmosphere with inspiration and emotions! This category is for all music lovers and musicians, where you can enjoy live performances, discover new genres, and share your experiences with like-minded people. Join streams, discuss the latest releases and events in the music industry, and share your own creations and performances. Discover the amazing world of sounds, where every performance is a unique story waiting for its listener!',
        thumbnailUrl: '/categories/music.webp',
      },
      {
        title: 'Call of Duty',
        slug: 'call-of-duty',
        description:
          'Immerse yourself in the exciting world of military operations and team battles in Call of Duty! This category is dedicated to fans of the legendary franchise, where you can watch intense matches, study tactics, and share experiences with other players. Join streams, discuss updates and innovations, and find allies for cooperative play across various modes. Explore dynamic maps, master unique weapons and tactics, and experience a world where every decision can be the key to victory in epic combat!',
        thumbnailUrl: '/categories/call-of-duty.webp',
      },
      {
        title: 'World of Tanks',
        slug: 'world-of-tanks',
        description:
          'Immerse yourself in the world of armored battles and strategic tactics in World of Tanks! This category is for all fans of the legendary tank battles, where you can watch thrilling matches, study the features of different tanks, and share experiences with fellow enthusiasts. Join streams, discuss the latest updates and balance changes, and find teammates for cooperative play in various modes. Discover exciting battles across diverse maps, upgrade your army, and develop strategic skills where every decision can change the course of the fight!',
        thumbnailUrl: '/categories/world-of-tanks.webp',
      },
      {
        title: 'League of Legends',
        slug: 'league-of-legends',
        description:
          'Immerse yourself in epic battles and strategic gameplay with League of Legends! This category is dedicated to fans of the legendary MOBA, where you can follow exciting matches, study strategies, and share experiences with other players. Join streams, discuss updates and patches, and find like-minded teammates. Discover unique champions, explore their abilities, and develop your skills to become a master of combat. Teamwork and adaptability are the keys to victory in this dynamic world!',
        thumbnailUrl: '/categories/league-of-legends.webp',
      },
      {
        title: 'Sport',
        slug: 'sport',
        description:
          'Immerse yourself in the thrilling world of sports, where passion, competition, and team spirit come together! This category is for all fans of an active lifestyle and sporting events, where you can follow exciting matches, discuss team strategies, and share your experiences with other enthusiasts. Join streams, keep up with the latest news and results, and find like-minded people for training and discussions. Discover the amazing world of sports, where every competition is an opportunity to show your strength and strive for victory!',
        thumbnailUrl: '/categories/sport.webp',
      },
    ];

    await prisma.category.createMany({
      data: categoriesData,
    });

    Logger.log('Database successfully filled');

    const categories = await prisma.category.findMany();

    const categoriesBySlug = Object.fromEntries(
      categories.map((category) => [category.slug, category]),
    );

    const streamTitles = {
      minecraft: [
        'Playing Minecraft: survival from scratch!',
        'Building epic structures in Minecraft!',
        'Minecraft secrets: the adventure begins!',
        'Creating a farm in Minecraft!',
        'Defeating the Ender Dragon!',
        'Exploring Minecraft dungeons!',
        'Magical potions and enchantments in Minecraft',
        'Automating resource gathering in Minecraft',
        'Fishing and hunting in Minecraft: collecting loot',
        'Crafting unique items in Minecraft',
      ],
      'grand-theft-auto-v': [
        'Completing GTA 5 at 100%',
        'Races and stunts in GTA Online',
        'GTA 5 story: back in action!',
        'Heists in GTA V: pulling off the job',
        'Having fun in Los Santos',
        'Discovering secret locations in GTA 5',
        'Playing "The Contract" missions in GTA Online',
        'Police missions in GTA 5',
        'Reviewing new cars and tuning in GTA Online',
        'Starting our own business in Los Santos',
      ],
      rust: [
        'Raiding bases in Rust',
        'Survival in the wasteland: Rust',
        'Testing new Rust mechanics!',
        'From newbie to pro in Rust',
        'PvP battles in the world of Rust',
        'Preparing raids in Rust: tactics and strategies',
        'Traps and defensive structures in Rust',
        'Searching for rare resources in Rust',
        'Exploring huge Rust maps',
        'Surviving in harsh Rust conditions',
      ],
      'cyberpunk-2077': [
        'Exploring Night City in Cyberpunk 2077',
        'Completing Cyberpunk story quests',
        'Modding and customization in Cyberpunk',
        'Weapons and hacks: Cyberpunk combat tactics',
        'Agent missions in the future world',
        'Cyber implants: upgrading the character',
        'Exploring the world of corporate conspiracies',
        'Fast net attack missions',
        'Doing side quests in Cyberpunk 2077',
        'Reviewing game updates and expansions',
      ],
      'just-chatting': [
        'Chatting with subscribers!',
        'Q&A: ask anything!',
        'Chill stream: talking about everything',
        'Your stories, our discussions',
        'Cozy talks and news',
        'Discussing the latest movies and series',
        'Music recommendations from viewers',
        'Your questions, our answers!',
        'Talking about the future of technology',
        'Discussing gaming industry trends',
      ],
      'red-dead-redemption-2': [
        'Adventures in the world of Red Dead Redemption 2',
        'Playing through RDR2 story: the Wild West calls',
        'Hunting and survival in RDR2',
        'Exploring the wild lands of RDR2',
        'Best missions in Red Dead Redemption 2',
        'Raiding bandit hideouts in RDR2',
        'Traveling across the Wild West',
        'Trading and resource gathering in RDR2',
        'Becoming bounty hunters in RDR2',
        'Reviewing legendary animals and trophies',
      ],
      learning: [
        'Learning the basics of photography',
        'How to master public speaking',
        'Diving into the art of drawing',
        'How to properly study foreign languages',
        'Time management for a productive life',
        'Understanding the psychology of communication',
        'Guitar basics for beginners',
        'Techniques for speed reading and memorization',
        'Learning cooking basics: let’s cook together',
        'Studying the fundamentals of financial literacy',
      ],
      fortnite: [
        'Fortnite stream: Battle Royale!',
        'Secrets of building in Fortnite',
        'Best tactics for victory in Fortnite',
        'Seasonal events in Fortnite: join in!',
        'Playing duos and squads in Fortnite',
        'Unlocking new skins in Fortnite',
        'How to get a win in Fortnite',
        'Fortnite challenges: completing them!',
        'Reviewing the new Fortnite battle pass',
        'Training in building and shooting',
      ],
      'counter-strike': [
        'Counter-Strike: Global Offensive stream!',
        'Pro tips for CS:GO gameplay',
        'Best maps for competitive play',
        'Understanding the meta in CS:GO',
        'Playing with friends in CS:GO',
        'Unlocking new weapons in CS:GO',
        'How to get a win in CS:GO',
        'CS:GO challenges: completing them!',
        'Reviewing the new CS:GO updates',
        'Training in aim and strategy',
      ],
      programming: [
        'Programming in JavaScript: from simple to complex',
        'Game development in Python: step by step',
        'Creating web applications with React: a practical guide',
        'Learning to develop mobile applications',
        'Understanding algorithms and data structures',
        'Working with APIs in modern applications',
        'Code testing: what you need to know',
        'Automating development processes',
        'Secrets of effective debugging',
        'Overview of modern web frameworks',
      ],
      'dota-2': [
        'Playing Dota 2: secrets of victory',
        'Hero overview in Dota 2: choosing your strategy',
        'Preparing for a Dota 2 tournament',
        'Analyzing the best Dota 2 matches',
        'Tips to improve your Dota 2 gameplay',
        'Support heroes: how to play correctly?',
        'Secrets of macro play in Dota 2',
        'Map control and roaming in Dota 2',
        'Playing as carry: winning matches',
        'Secrets of victory in team fights',
      ],
      'brawl-stars': [
        'Streaming Brawl Stars: best brawlers!',
        'Tips for playing Brawl Stars',
        'Participating in Brawl Stars events',
        'Testing new modes in Brawl Stars!',
        'Discussing strategies for Brawl Stars',
        'How to choose the best brawler for each mode',
        'Playing duos and teams in Brawl Stars',
        'Completing seasonal events in Brawl Stars',
        'Unlocking new skins and rewards',
        'Secrets of upgrading brawlers',
      ],
      'clash-royale': [
        'Battles in Clash Royale: strategies and tactics',
        'Participating in Clash Royale tournaments',
        'Card reviews in Clash Royale',
        'Reaching new heights in Clash Royale',
        'Secrets of successful Clash Royale gameplay',
        'Building decks for victory in Clash Royale',
        'Reviewing new cards and mechanics in Clash Royale',
        'Best moments from Clash Royale tournaments',
        'Streaming clan battles in Clash Royale',
        'Winning duels and competitions',
      ],
      music: [
        'Music news: discussing the latest hits!',
        'Listening to and discussing favorite albums',
        'Talking about music genres: what to listen to?',
        'Creating music together!',
        'Music challenges: join in!',
        'Reviewing musical instruments: choosing yours',
        'Exploring music trends of 2024',
        'Music reactions: listening together',
        'Chill-out stream: relaxing music session',
        'Interactive playlist: pick the tracks',
      ],
      'call-of-duty': [
        'Streaming Call of Duty: epic battles!',
        'Tips and tricks for Call of Duty multiplayer',
        'Exploring new maps in Call of Duty',
        'Completing campaign missions in Call of Duty',
        'Discussing weapon loadouts and strategies',
        'Participating in Call of Duty tournaments',
        'Reviewing updates and new features',
        'Team play: winning together in Call of Duty',
        'Zombie mode adventures in Call of Duty',
        'Secrets to mastering Call of Duty gameplay',
      ],
      'world-of-tanks': [
        'Battles in World of Tanks: tactics and strategies',
        'Best tanks in World of Tanks',
        'Completing quests in World of Tanks',
        'Reviewing updates in World of Tanks',
        'Streaming battles in World of Tanks',
        'PvP fights: learning to win',
        'Creating our own team for WoT tournaments',
        'Tank settings for better gameplay',
        'Unlocking rare tanks and achievements',
        'Secrets of capturing key points in battles',
      ],
      'league-of-legends': [
        'Streaming League of Legends: epic matches!',
        'Champion overview: choosing your playstyle',
        'Preparing for LoL tournaments',
        'Analyzing pro matches in League of Legends',
        'Tips to improve your LoL gameplay',
        'Support champions: how to play effectively',
        'Secrets of macro play in League of Legends',
        'Map control and roaming strategies',
        'Playing as ADC: carrying the team',
        'Winning teamfights: strategies for success',
      ],
      sport: [
        'Streaming sports events: live commentary!',
        'Discussing the latest sports news and results',
        'Analyzing team strategies and tactics',
        'Participating in sports discussions and debates',
        'Reviewing sports equipment and gear',
        'Following the latest sports trends and innovations',
        'Sharing personal sports experiences and achievements',
        'Discussing the psychology of sports and motivation',
        'Exploring the history of sports and legendary athletes',
        'Organizing sports competitions and tournaments',
      ],
    };

    const usernames = [
      'stintik',
      'hoanghiep',
      'alex',
      'bella',
      'carter',
      'dylan',
      'ethan',
      'fiona',
      'grace',
      'henry',
      'isabella',
      'jackson',
      'kate',
      'liam',
      'mia',
      'noah',
      'oliver',
      'paige',
      'quinn',
      'ryan',
      'sophia',
      'thomas',
      'uma',
      'victor',
      'willow',
      'xander',
      'yara',
      'zane',
      'aaron',
      'abigail',
      'adam',
      'amelia',
      'andrew',
      'anna',
      'anthony',
      'asher',
      'audrey',
      'aurora',
      'austin',
      'ava',
      'avery',
      'benjamin',
      'brooklyn',
      'caleb',
      'cameron',
      'caroline',
      'charles',
      'charlotte',
      'chloe',
      'christian',
      'christopher',
      'claire',
      'colton',
      'connor',
      'cooper',
      'cora',
      'daniel',
      'david',
      'declan',
      'dominic',
      'eleanor',
      'elena',
      'eliana',
      'elijah',
      'elizabeth',
      'ella',
      'ellie',
      'emilia',
      'emily',
      'emma',
      'eva',
      'everly',
      'ezra',
      'gabriel',
      'gavin',
      'gianna',
      'greyson',
      'hailey',
      'hannah',
      'harper',
      'harrison',
      'hazel',
      'hunter',
      'ian',
      'isaac',
      'isla',
      'ivy',
      'jacob',
      'jaden',
      'james',
      'jaxon',
      'jayden',
      'jeremiah',
      'john',
      'jonathan',
      'jordan',
      'jose',
      'joseph',
      'joshua',
      'josiah',
    ];

    await prisma.$transaction(async (tx) => {
      for (const username of usernames) {
        const randomCategory =
          categoriesBySlug[
            Object.keys(categoriesBySlug)[
              Math.floor(Math.random() * Object.keys(categoriesBySlug).length)
            ]
          ];

        const userExists = await tx.user.findUnique({
          where: { username },
        });

        if (!userExists) {
          const createdUser = await tx.user.create({
            data: {
              email: `${username}@zstream.com`,
              password: await hash('123456789'),
              username,
              displayName: username,
              avatar: `/channels/${username}.webp`,
              isEmailVerified: true,
              socialLinks: {
                createMany: {
                  data: [
                    {
                      title: 'Telegram',
                      url: `https://t.me/${username}`,
                      position: 1,
                    },
                    {
                      title: 'YouTube',
                      url: `https://youtube.com/@${username}`,
                      position: 2,
                    },
                  ],
                },
              },
            },
          });

          const randomTitles = streamTitles[randomCategory.slug];
          const randomTitle =
            randomTitles[Math.floor(Math.random() * randomTitles.length)];

          await tx.stream.create({
            data: {
              title: randomTitle,
              thumbnailUrl: `/streams/${createdUser.username}.webp`,
              user: {
                connect: {
                  id: createdUser.id,
                },
              },
              category: {
                connect: {
                  id: randomCategory.id,
                },
              },
            },
          });

          Logger.log(
            `User ${createdUser.username} and their stream were successfully created`,
          );
        }
      }
    });

    Logger.log('Database filling completed successfully');
  } catch (error) {
    Logger.error(error);
    throw new BadRequestException('Error while filling the database');
  } finally {
    Logger.log('Closing database connection...');
    await prisma.$disconnect();
    Logger.log('Database connection successfully closed');
  }
}

main();
