import {
  PostgreSqlContainer,
  StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import postgres from 'postgres';
import { drizzle, PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { randomUUID } from 'crypto';
import { DrizzleCardQueryRepository } from '../../infrastructure/repositories/DrizzleCardQueryRepository';
import { cards } from '../../infrastructure/repositories/schema/card.sql';
import {
  collections,
  collectionCards,
} from '../../infrastructure/repositories/schema/collection.sql';
import { libraryMemberships } from '../../infrastructure/repositories/schema/libraryMembership.sql';
import { connections } from '../../infrastructure/repositories/schema/connection.sql';
import { createTestSchema } from '../test-utils/createTestSchema';
import { CardTypeEnum } from '../../domain/value-objects/CardType';
import { ConnectionTypeEnum } from '../../domain/value-objects/ConnectionType';

describe('DrizzleCardQueryRepository - getBatchUrlStats', () => {
  let container: StartedPostgreSqlContainer;
  let db: PostgresJsDatabase;
  let queryRepository: DrizzleCardQueryRepository;

  const alice = 'did:plc:alice';
  const bob = 'did:plc:bob';
  const urlA = 'https://example.com/a';
  const urlB = 'https://example.com/b';
  const urlC = 'https://example.com/c';

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:14').start();
    const connectionString = container.getConnectionUri();
    process.env.DATABASE_URL = connectionString;
    const client = postgres(connectionString);
    db = drizzle(client);
    queryRepository = new DrizzleCardQueryRepository(db);
    await createTestSchema(db);
  }, 60000);

  afterAll(async () => {
    await container.stop();
  });

  beforeEach(async () => {
    await db.delete(connections);
    await db.delete(collectionCards);
    await db.delete(collections);
    await db.delete(libraryMemberships);
    await db.delete(cards);
  });

  async function insertUrlCard(authorId: string, url: string) {
    const id = randomUUID();
    await db.insert(cards).values({
      id,
      authorId,
      type: CardTypeEnum.URL,
      contentData: { url },
      url,
    });
    await db
      .insert(libraryMemberships)
      .values({ cardId: id, userId: authorId });
    return id;
  }

  async function insertNoteCard(
    authorId: string,
    url: string,
    parentId: string,
  ) {
    await db.insert(cards).values({
      id: randomUUID(),
      authorId,
      type: CardTypeEnum.NOTE,
      contentData: { text: 'note' },
      url,
      parentCardId: parentId,
    });
  }

  async function insertCollectionWith(cardIds: string[]) {
    const id = randomUUID();
    await db.insert(collections).values({
      id,
      authorId: alice,
      name: 'c',
      accessType: 'OPEN',
    });
    for (const cardId of cardIds) {
      await db
        .insert(collectionCards)
        .values({ id: randomUUID(), collectionId: id, cardId, addedBy: alice });
    }
  }

  async function insertConnection(
    curatorId: string,
    source: { type: string; value: string },
    target: { type: string; value: string },
    connectionType?: ConnectionTypeEnum,
  ) {
    await db.insert(connections).values({
      id: randomUUID(),
      curatorId,
      sourceType: source.type,
      sourceValue: source.value,
      targetType: target.type,
      targetValue: target.value,
      connectionType: connectionType ?? null,
    });
  }

  it('returns zeroed stats for every requested URL with no data', async () => {
    const result = await queryRepository.getBatchUrlStats([urlA, urlB]);

    expect(result.size).toBe(2);
    expect(result.get(urlA)).toEqual({
      libraryCount: 0,
      noteCount: 0,
      collectionCount: 0,
      annotationCount: 0,
      connections: {
        total: 0,
        forwardTotal: 0,
        backwardTotal: 0,
        byType: new Map(),
        forwardByType: new Map(),
        backwardByType: new Map(),
      },
      urlInLibrary: undefined,
      urlIsConnected: undefined,
    });
  });

  it('returns an empty map for no URLs', async () => {
    const result = await queryRepository.getBatchUrlStats([]);
    expect(result.size).toBe(0);
  });

  it('counts library, notes and collections per URL', async () => {
    const aliceA = await insertUrlCard(alice, urlA);
    const bobA = await insertUrlCard(bob, urlA);
    const aliceB = await insertUrlCard(alice, urlB);
    await insertNoteCard(alice, urlA, aliceA);
    await insertNoteCard(bob, urlA, bobA);
    // Two collections contain urlA cards (one contains both); one contains urlB
    await insertCollectionWith([aliceA, bobA]);
    await insertCollectionWith([bobA, aliceB]);

    const result = await queryRepository.getBatchUrlStats([urlA, urlB]);

    expect(result.get(urlA)).toMatchObject({
      libraryCount: 2,
      noteCount: 2,
      collectionCount: 2,
    });
    expect(result.get(urlB)).toMatchObject({
      libraryCount: 1,
      noteCount: 0,
      collectionCount: 1,
    });
  });

  it('counts connections by direction and type, including CARD counterparts', async () => {
    const url = (value: string) => ({ type: 'URL', value });
    await insertConnection(
      alice,
      url(urlA),
      url(urlB),
      ConnectionTypeEnum.SUPPORTS,
    );
    await insertConnection(
      bob,
      url(urlA),
      url(urlC),
      ConnectionTypeEnum.SUPPORTS,
    );
    await insertConnection(
      bob,
      url(urlC),
      url(urlA),
      ConnectionTypeEnum.OPPOSES,
    );
    // Untyped: counts toward totals only
    await insertConnection(bob, url(urlB), url(urlA));
    // URL→CARD: counted for the URL endpoint
    await insertConnection(bob, url(urlA), {
      type: 'CARD',
      value: randomUUID(),
    });

    const result = await queryRepository.getBatchUrlStats([urlA, urlB]);

    const a = result.get(urlA)!.connections;
    expect(a.forwardTotal).toBe(3); // includes the URL→CARD connection
    expect(a.backwardTotal).toBe(2);
    expect(a.total).toBe(5); // no connection anchors urlA on both sides
    expect(a.forwardByType).toEqual(
      new Map([[ConnectionTypeEnum.SUPPORTS, 2]]),
    );
    expect(a.backwardByType).toEqual(
      new Map([[ConnectionTypeEnum.OPPOSES, 1]]),
    );
    expect(a.byType).toEqual(
      new Map([
        [ConnectionTypeEnum.SUPPORTS, 2],
        [ConnectionTypeEnum.OPPOSES, 1],
      ]),
    );

    // urlA→urlB counted as backward for urlB in the same query as urlA's forward
    const b = result.get(urlB)!.connections;
    expect(b.forwardTotal).toBe(1);
    expect(b.backwardTotal).toBe(1);
    expect(b.total).toBe(2);
    expect(b.backwardByType).toEqual(
      new Map([[ConnectionTypeEnum.SUPPORTS, 1]]),
    );
  });

  it('counts annotation-anchored connections on the annotation URL', async () => {
    const parentA = await insertUrlCard(alice, urlA);
    const annA = randomUUID();
    await db.insert(cards).values({
      id: annA,
      authorId: alice,
      type: CardTypeEnum.ANNOTATION,
      contentData: { note: 'passage' },
      url: urlA,
    });
    // NOTE cards on the URL do not anchor connections
    const noteA = randomUUID();
    await db.insert(cards).values({
      id: noteA,
      authorId: alice,
      type: CardTypeEnum.NOTE,
      contentData: { text: 'n' },
      url: urlA,
      parentCardId: parentA,
    });

    const url = (value: string) => ({ type: 'URL', value });
    // annotation of urlA → urlB: forward for urlA, backward for urlB
    await insertConnection(
      alice,
      { type: 'CARD', value: annA },
      url(urlB),
      ConnectionTypeEnum.RELATED,
    );
    // urlC → annotation of urlA: backward for urlA
    await insertConnection(bob, url(urlC), { type: 'CARD', value: annA });
    // note-card endpoints never anchor: this contributes to urlC's counts
    // (its URL endpoint) but must not count toward urlA's
    await insertConnection(bob, { type: 'CARD', value: noteA }, url(urlC));

    const result = await queryRepository.getBatchUrlStats([urlA, urlB], alice);

    const a = result.get(urlA)!.connections;
    expect(a.forwardTotal).toBe(1);
    expect(a.backwardTotal).toBe(1);
    expect(a.forwardByType).toEqual(new Map([[ConnectionTypeEnum.RELATED, 1]]));

    const b = result.get(urlB)!.connections;
    expect(b.forwardTotal).toBe(0);
    expect(b.backwardTotal).toBe(1);

    // Alice's annotation-anchored connection marks urlA as connected
    expect(result.get(urlA)).toMatchObject({ urlIsConnected: true });
  });

  it('counts a connection anchored on both sides of the same URL once in total', async () => {
    await insertUrlCard(alice, urlA);
    const ann1 = randomUUID();
    const ann2 = randomUUID();
    for (const id of [ann1, ann2]) {
      await db.insert(cards).values({
        id,
        authorId: alice,
        type: CardTypeEnum.ANNOTATION,
        contentData: { note: 'passage' },
        url: urlA,
      });
    }

    // Two annotations of the same URL: forward via its source, backward via
    // its target — but one connection overall
    await insertConnection(
      alice,
      { type: 'CARD', value: ann1 },
      { type: 'CARD', value: ann2 },
      ConnectionTypeEnum.RELATED,
    );

    const result = await queryRepository.getBatchUrlStats([urlA]);

    const a = result.get(urlA)!.connections;
    expect(a.forwardTotal).toBe(1);
    expect(a.backwardTotal).toBe(1);
    expect(a.total).toBe(1);
    expect(a.byType).toEqual(new Map([[ConnectionTypeEnum.RELATED, 1]]));
  });

  it('sets caller flags only when a calling user is given', async () => {
    await insertUrlCard(alice, urlA);
    await insertConnection(
      alice,
      { type: 'URL', value: urlC },
      { type: 'URL', value: urlB },
    );
    // Alice's URL→CARD connection marks urlA as connected
    await insertConnection(
      alice,
      { type: 'URL', value: urlA },
      { type: 'CARD', value: randomUUID() },
    );

    const result = await queryRepository.getBatchUrlStats(
      [urlA, urlB, urlC],
      alice,
    );

    expect(result.get(urlA)).toMatchObject({
      urlInLibrary: true,
      urlIsConnected: true,
    });
    expect(result.get(urlB)).toMatchObject({
      urlInLibrary: false,
      urlIsConnected: true,
    });
    expect(result.get(urlC)).toMatchObject({
      urlInLibrary: false,
      urlIsConnected: true,
    });
  });
});
