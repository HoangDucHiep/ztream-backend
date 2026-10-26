import { Prisma, PrismaClient } from '@/prisma/generated';
import { BadRequestException, Logger } from '@nestjs/common';
import { hash } from 'argon2';
import { USER_NAMES } from './data/user.data';
import { CATEGORIES } from './data/categories.data';
import { STREAM_TITLES } from './data/streams.data';

const prisma = new PrismaClient({
  transactionOptions: {
    maxWait: 10000,
    timeout: 4000000,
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

    await prisma.category.createMany({
      data: CATEGORIES,
    });

    Logger.log('Database successfully filled');

    const categories = await prisma.category.findMany();

    const categoriesBySlug = Object.fromEntries(
      categories.map((category) => [category.slug, category]),
    );

    await prisma.$transaction(async (tx) => {
      for (const username of USER_NAMES) {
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
              notificationSettings: {
                create: {},
              },
            },
          });

          const randomTitles = STREAM_TITLES[randomCategory.slug];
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
