import {
  SimpleGrid,
  Image,
  Text,
  BackgroundImage,
  Title,
  Stack,
  Container,
  Box,
  Center,
  Group,
  Anchor,
  Avatar,
  Badge,
} from '@mantine/core';
import BG from '@/assets/semble-bg.webp';
import DarkBG from '@/assets/semble-bg-dark.webp';
import CtaSignup from '@/assets/cta-signup.webp';
import CtaSignupDark from '@/assets/cta-signup-dark.webp';
import ChromeIcon from '@/assets/icons/chrome-icon.svg';
import FirefoxIcon from '@/assets/icons/firefox-icon.svg';
import SembleLogo from '@/assets/semble-logo-full.svg';
import Footer from '@/components/landing/footer/Footer';
import FAQ from '@/components/landing/faq/FAQ';
import BrowserTabs from '@/components/landing/browserTabs/BrowserTabs';
import KnowledgeTrail from '@/components/landing/knowledgeTrail/KnowledgeTrail';
import OrbitalHero from '@/components/landing/orbitalHero/OrbitalHero';
import IdentityWeb from '@/components/landing/identityWeb/IdentityWeb';
import HeaderSearchBar from '@/components/landing/headerSearchBar/HeaderSearchBar';
import GetExtensionMenu from '@/components/landing/getExtensionMenu/GetExtensionMenu';
import TreeShadows from '@/components/landing/treeShadows/TreeShadows';
import ExtendBento from '@/components/landing/extendBento/ExtendBento';
import AnnotateSpread from '@/components/landing/annotateSpread/AnnotateSpread';
import SectionLink from '@/components/landing/sectionLink/SectionLink';
import { Fragment, Suspense } from 'react';
import AuthButtons from '@/components/landing/authButtons/AuthButtons';
import { IoPlayCircle } from 'react-icons/io5';
import { LinkButton } from '@/components/link/MantineLink';
import { BiRightArrowAlt } from 'react-icons/bi';
import { TbStackForward } from 'react-icons/tb';
import { MdOutlineInstallMobile } from 'react-icons/md';
import { getBlueskyProfile } from '@/features/platforms/bluesky/lib/dal';
import { verifySessionOnServer } from '@/lib/auth/dal.server';
import Script from 'next/script';
import LandingVisitTracker from '@/features/landing/components/landingVisitTracker/LandingVisitTracker';
import LandingRecapButton from '@/features/recap/components/landingRecapButton/LandingRecapButton';
import { isRecapPromoLive } from '@/features/recap/lib/recapPromo';

// CTA artwork. Drawn as a CSS background rather than an <img> so the browser
// skips the layer for the inactive colour scheme — a hidden <img> still fetches
// its src, a background on a display:none element does not.
const CTA_MASK =
  'radial-gradient(ellipse 60% 55% at 50% 50%, black 15%, transparent 80%)';
const ctaArtwork = (src: string) => ({
  backgroundImage: `url(${src})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  maskImage: CTA_MASK,
  WebkitMaskImage: CTA_MASK,
});

const testimonials = [
  {
    name: 'Mark',
    handle: 'uppy-hacker.bsky.social',
    quote:
      'Becoming risky taking a *quick* look @semble.so of a morning...so many inviting rabbit holes to get drawn down!',
    postUrl:
      'https://bsky.app/profile/uppy-hacker.bsky.social/post/3mfncyruev22l',
  },
  {
    name: 'Brady Hawkins',
    handle: 'bradyhawkins.dev',
    quote:
      "The articles that people are bookmarking on @semble.so are high quality. It's quickly becoming my go to place to consume dev content",
    postUrl: 'https://bsky.app/profile/bradyhawkins.dev/post/3mgnax5m5222w',
  },
  {
    name: 'Victoria',
    handle: 'vicwalker.dev.br',
    quote:
      "“I love seeing notifications about a new connection being added to a card on Semble. Sometimes I discover some cool stuff I haven't seen before.”",
    postUrl: 'https://bsky.app/profile/vicwalker.dev.br/post/3mk2guqehac23',
  },
  {
    name: 'Rafael M Batista',
    handle: 'rafmbatista.bsky.social',
    quote: `Products like @margin.at and @semble.so have the potential to change scientific publishing as we know it today. These are early-stage products but they're clearly ahead of the curve when it comes to new ways to organize and share knowledge.`,
    postUrl:
      'https://bsky.app/profile/rafmbatista.bsky.social/post/3mrknotr77s2l',
  },
];

export default function Page() {
  const session = verifySessionOnServer();

  return (
    // overflowAnchor: Chrome's scroll anchoring compensates frame-by-frame while
    // a collapse animates open, dragging the clicked FAQ question up out of
    // view. Scoped to this page rather than <body> — the feeds need anchoring to
    // hold position while off-screen cards resolve and resize.
    <Box
      component="section"
      pos="relative"
      h="100svh"
      w="100%"
      style={{ overflowAnchor: 'none' }}
    >
      {/* light mode bg */}
      <BackgroundImage src={BG.src} darkHidden h="100svh" pos={'absolute'} />

      {/* dark mode bg */}
      <BackgroundImage
        src={DarkBG.src}
        lightHidden
        h="100svh"
        pos={'absolute'}
      />

      <Box pos="relative" style={{ zIndex: 1 }}>
        {/* subtle tree shadows filling the gap between hero and footer */}
        <TreeShadows />
        <LandingVisitTracker>
          <Content session={session} />
        </LandingVisitTracker>
      </Box>
    </Box>
  );
}

async function TestimonialAvatar(props: { handle: string; name: string }) {
  const profile = await getBlueskyProfile(props.handle);

  return (
    <Avatar src={profile?.avatar ?? null} alt={props.name} radius={'xl'} />
  );
}

async function LoginButton(props: {
  session: ReturnType<typeof verifySessionOnServer>;
}) {
  if (await props.session) return null;

  return (
    <LinkButton href="/login" size="sm" variant="inverse">
      Log in
    </LinkButton>
  );
}

function Content(props: { session: ReturnType<typeof verifySessionOnServer> }) {
  return (
    <Fragment>
      <Script src="https://tally.so/widgets/embed.js" strategy="lazyOnload" />
      <Container size="xl" p="sm" my="auto" data-analytics-section="header">
        <Group justify="space-between" wrap="nowrap" gap="sm">
          {/* md+: flex={1} makes left/right spacers equal so the search bar is
              perfectly centered (original look). Below md they shrink to their
              content so the buttons never clip and the search bar gives up space. */}
          <Group flex={{ base: '0 0 auto', md: 1 }}>
            <Image
              src={SembleLogo.src}
              alt="Semble logo"
              w={110}
              h="auto"
              style={{ flexShrink: 0 }}
            />
          </Group>
          <Box
            flex={{ base: '0 1 auto', md: '0 0 auto' }}
            w={380}
            maw="100%"
            mx="md"
            visibleFrom="sm"
          >
            <HeaderSearchBar />
          </Box>
          <Group
            flex={{ base: '0 0 auto', md: 1 }}
            justify="flex-end"
            wrap="nowrap"
            style={{ flexShrink: 0 }}
          >
            <GetExtensionMenu />
            <Suspense>
              <LoginButton session={props.session} />
            </Suspense>
          </Group>
        </Group>
      </Container>

      <Center mih="100svh" pt={{ base: '2rem', xs: '5rem' }}>
        <Container size="xl" p="sm" my="auto">
          <Stack gap="5rem" align="center">
            <Stack
              gap="xs"
              align="center"
              maw={700}
              data-analytics-section="hero"
            >
              {/* The video returns when the recap promo ends */}
              {isRecapPromoLive() ? (
                <LandingRecapButton />
              ) : (
                <LinkButton
                  href={'https://www.youtube.com/watch?v=ptOMKK1lC4Q'}
                  size="compact-sm"
                  variant="default"
                  rightSection={<IoPlayCircle />}
                  style={{
                    color:
                      'light-dark(var(--mantine-color-blue-6), var(--mantine-color-blue-3))',
                    backgroundColor:
                      'light-dark(var(--mantine-color-blue-0), var(--mantine-color-dark-6))',
                    borderColor:
                      'light-dark(var(--mantine-color-blue-2), rgba(35, 175, 237, 0.25))',
                  }}
                >
                  Watch: why we&apos;re building Semble
                </LinkButton>
              )}
              <Title order={1} fw={700} fz="2.4rem" ta={'center'}>
                Save what matters <br /> Make sense of it together
              </Title>

              {/* light mode subtitle */}
              <Text
                fw={600}
                fz={'xl'}
                c="#1F6144"
                ta={'center'}
                maw={340}
                darkHidden
              >
                Semble is a collaborative space for mapping the web, connecting
                ideas, and building shared knowledge
              </Text>

              {/* dark mode subtitle */}
              <Text
                fw={600}
                fz="xl"
                c="#1e4dd9"
                ta={'center'}
                maw={340}
                lightHidden
              >
                Semble is a collaborative space for mapping the web, connecting
                ideas, and building shared knowledge
              </Text>

              <AuthButtons />
            </Stack>

            <Stack gap={'9rem'} mt={'5rem'}>
              <Stack align="center" gap={'xs'} data-analytics-section="curate">
                <Badge variant="default" color="tangerine">
                  Curate
                </Badge>
                <Title order={2} ta={'center'} maw={380}>
                  Turn bookmarks into knowledge trails
                </Title>
                <Text fw={500} fz="lg" c="dimmed" ta={'center'} maw={300}>
                  Save links, connect related ideas, and curate collections on
                  your own or collaboratively.
                </Text>
                <Box mt="md" w="100%" py="lg">
                  <Stack align="center" gap={'xs'}>
                    <Text fw={600} c={'tangerine'}>
                      Every link you add becomes a starting point...
                    </Text>
                    <BrowserTabs />
                  </Stack>
                </Box>
                <Box w="100%">
                  <KnowledgeTrail />
                </Box>
              </Stack>

              <Stack
                align="center"
                gap={'xl'}
                data-analytics-section="annotate"
              >
                <Stack align="center" gap={'xs'}>
                  <Badge variant="default" color="yellow">
                    Annotate
                  </Badge>
                  <Title order={2} ta={'center'} maw={400}>
                    Save the passage, not just the page
                  </Title>
                  <Text fw={500} fz="lg" c="dimmed" ta={'center'} maw={300}>
                    Highlight what stands out on any web page with the{' '}
                    <SectionLink targetId="extension">
                      browser extension
                    </SectionLink>{' '}
                    or in Semble&apos;s reader, and add a note on why it
                    matters.
                  </Text>
                  <Text fw={500} fz="lg" c="dimmed" ta={'center'} maw={300}>
                    Collect and connect annotations like links, and see what
                    others highlighted on the same page.
                  </Text>
                </Stack>

                <Stack gap={'xl'} align="center" w="100%">
                  <Box w="100%" mt={{ base: '1rem', md: '2rem' }}>
                    <AnnotateSpread />
                  </Box>

                  <Text fw={500} fz="sm" c="gray" ta="center" maw={400}>
                    Works with{' '}
                    <Anchor
                      href="https://margin.at"
                      target="_blank"
                      rel="noopener noreferrer"
                      c="blue"
                      inherit
                    >
                      Margin
                    </Anchor>
                    , so annotations you make in either app show up in both
                  </Text>
                </Stack>
              </Stack>

              <Stack
                align="center"
                gap={'xl'}
                data-analytics-section="discover"
              >
                <Stack align="center" gap={'xs'}>
                  <Badge variant="default" color="blue">
                    Discover
                  </Badge>
                  <Title order={2} ta={'center'} maw={400}>
                    Find your way through the web with the people you trust
                  </Title>
                  <Text fw={500} fz="lg" c="dimmed" ta={'center'} maw={300}>
                    Find high-quality search results powered by the community.
                    Follow and discover interesting curators and collections.
                  </Text>
                  <Text fw={500} fz="lg" c="dimmed" ta={'center'} maw={300}>
                    Tune your notifications to the interactions that matter to
                    you. Explore a living map of the web that you helped create.
                  </Text>
                </Stack>
                <Box w="100%" mt={{ base: '1rem', md: '2rem' }}>
                  <OrbitalHero />
                </Box>
              </Stack>

              <Stack align="center" gap={'xl'} data-analytics-section="extend">
                <Stack align="center" gap={'xs'}>
                  <Badge variant="default" color="green">
                    Extend
                  </Badge>
                  <Title order={2} ta={'center'} maw={400}>
                    Your workflow, your way
                  </Title>
                  <Text fw={500} fz="lg" c="dimmed" ta={'center'} maw={300}>
                    Integrate Semble into your existing knowledge workflows or
                    create something entirely new.
                  </Text>
                  <Text fw={500} fz="lg" c="dimmed" ta={'center'} maw={300}>
                    Use community-built plugins and automations or{' '}
                    <Anchor
                      href="https://docs.cosmik.network/semble-api"
                      target="_blank"
                      rel="noopener noreferrer"
                      c="blue"
                      inherit
                    >
                      tap the API
                    </Anchor>{' '}
                    to build your own — all on top of a living network.
                  </Text>
                </Stack>

                <Stack gap={'md'} align="center">
                  <ExtendBento />

                  <Text fw={500} fz="sm" c="gray" ta="center" maw={400}>
                    See what people are building in the{' '}
                    <Anchor
                      href="https://semble.so/profile/semble.so/collections/3mrbbmxuv3m2f"
                      target="_blank"
                      rel="noopener noreferrer"
                      c="blue"
                      inherit
                    >
                      Community Contributions
                    </Anchor>{' '}
                    and{' '}
                    <Anchor
                      href="https://semble.so/profile/cosmik.network/collections/3m55qi4wrlr2h"
                      target="_blank"
                      rel="noopener noreferrer"
                      c="blue"
                      inherit
                    >
                      Community Tinkering
                    </Anchor>{' '}
                    collections
                  </Text>
                </Stack>
              </Stack>

              <Stack
                align="center"
                gap={'xs'}
                data-analytics-section="yours_to_keep"
              >
                <Badge variant="default" color="grape">
                  Yours to keep
                </Badge>
                <Title order={2} ta={'center'} maw={400}>
                  What you make here stays yours
                </Title>
                <Text fw={500} fz="lg" c="dimmed" ta={'center'} maw={300}>
                  Semble is built on the{' '}
                  <Anchor component="a" href="#open-social" c="blue" inherit>
                    open social web
                  </Anchor>
                  , so your content, identity, and social connections are owned
                  by you, not us.
                </Text>
                <Text fw={500} fz="lg" c="dimmed" ta={'center'} maw={300}>
                  Use them in other apps, build on them however you want, and if
                  you ever decide to leave, take everything with you.
                </Text>
                <Box w="100%">
                  <IdentityWeb />
                </Box>
              </Stack>

              <Stack
                id="faq"
                data-analytics-section="faq"
                align="center"
                gap={'xl'}
                w="100%"
                style={{ scrollMarginTop: '1rem' }}
              >
                <Stack align="center" gap={'xs'}>
                  <Badge variant="default" color="gray">
                    FAQ
                  </Badge>
                  <Title order={2} ta={'center'} maw={350}>
                    Things you might be wondering about
                  </Title>
                </Stack>
                <FAQ />
              </Stack>

              {/* The artwork is an absolute layer behind the copy, so the
                  section is sized by its content instead of by a fixed image
                  box — it survives the copy growing or shrinking. */}
              <Box pos="relative" w="100%" data-analytics-section="signup_cta">
                {/* light mode cta bg */}
                <Box
                  pos="absolute"
                  inset={0}
                  darkHidden
                  style={{
                    ...ctaArtwork(CtaSignup.src),
                    zIndex: 0,
                    pointerEvents: 'none',
                  }}
                />

                {/* dark mode cta bg */}
                <Box
                  pos="absolute"
                  inset={0}
                  lightHidden
                  style={{
                    ...ctaArtwork(CtaSignupDark.src),
                    zIndex: 0,
                    pointerEvents: 'none',
                  }}
                />

                {/* justify="center" so the copy sits centred in the artwork's
                    380px like it did as an overlay. */}
                <Stack
                  align="center"
                  justify="center"
                  gap={'xl'}
                  pos="relative"
                  px="md"
                  py={{ base: '2.5rem', sm: '4rem' }}
                  mih={380}
                  style={{ zIndex: 1 }}
                >
                  <Title order={2} ta={'center'} maw={400}>
                    What matters to you, <br /> matters to the network
                  </Title>

                  {/* Wider than the title: this is four link chips whose
                      icon+label pairs can't break (whiteSpace: nowrap), so a
                      narrow measure forces ragged lines around them. */}
                  <Text
                    fw={600}
                    fz="lg"
                    ta="center"
                    maw={{ base: '100%', sm: 560 }}
                  >
                    Take Semble with you — get the extension for{' '}
                    <Anchor
                      href="https://chromewebstore.google.com/detail/semble/dciebmpcjkmjbcgfdlinfgpjimhhchlg"
                      target="_blank"
                      rel="noopener noreferrer"
                      c="light-dark(#1F6144, #1e4dd9)"
                      inherit
                      underline="always"
                      style={{
                        textUnderlineOffset: 5,
                        textDecorationThickness: 1,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <Image
                        src={ChromeIcon.src}
                        alt=""
                        w={17}
                        h={17}
                        fit="contain"
                        display="inline-block"
                        style={{ verticalAlign: '-3px', marginRight: 4 }}
                      />
                      Chrome
                    </Anchor>{' '}
                    or{' '}
                    <Anchor
                      href="https://addons.mozilla.org/en-US/firefox/addon/semble/"
                      target="_blank"
                      rel="noopener noreferrer"
                      c="light-dark(#1F6144, #1e4dd9)"
                      inherit
                      underline="always"
                      style={{
                        textUnderlineOffset: 5,
                        textDecorationThickness: 1,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <Image
                        src={FirefoxIcon.src}
                        alt=""
                        w={17}
                        h={17}
                        fit="contain"
                        display="inline-block"
                        style={{ verticalAlign: '-3px', marginRight: 4 }}
                      />
                      Firefox
                    </Anchor>
                    , or save on the go with the{' '}
                    <Anchor
                      href="/ios-shortcut"
                      target="_blank"
                      c="light-dark(#1F6144, #1e4dd9)"
                      inherit
                      underline="always"
                      style={{
                        textUnderlineOffset: 5,
                        textDecorationThickness: 1,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <TbStackForward
                        size={17}
                        style={{ verticalAlign: '-3px', marginRight: 4 }}
                      />
                      iOS shortcut
                    </Anchor>{' '}
                    or the{' '}
                    <Anchor
                      href="/install-app"
                      target="_blank"
                      c="light-dark(#1F6144, #1e4dd9)"
                      inherit
                      underline="always"
                      style={{
                        textUnderlineOffset: 5,
                        textDecorationThickness: 1,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <MdOutlineInstallMobile
                        size={17}
                        style={{ verticalAlign: '-3px', marginRight: 4 }}
                      />
                      web app
                    </Anchor>
                    .
                  </Text>

                  <LinkButton
                    href="/signup"
                    size="lg"
                    rightSection={<BiRightArrowAlt size={18} />}
                  >
                    Get Started
                  </LinkButton>
                </Stack>
              </Box>

              <Stack
                align="center"
                gap={'xl'}
                data-analytics-section="testimonials"
              >
                <Stack gap={'xl'} align="center">
                  <Stack gap={'xs'} align="center">
                    <Title order={2} ta={'center'} maw={400}>
                      What’s the word on Semble?
                    </Title>
                    <Text fw={500} fz="lg" c="dimmed" ta={'center'}>
                      We put them all in{' '}
                      <Anchor
                        href="https://semble.so/profile/cosmik.network/collections/3m53smjjk7527"
                        target="_blank"
                        rel="noopener noreferrer"
                        c="blue"
                        inherit
                      >
                        a collection
                      </Anchor>
                      , of course
                    </Text>
                  </Stack>

                  <SimpleGrid
                    cols={{ base: 1, xs: 2, sm: 2, md: 3, lg: 4 }}
                    spacing={{ base: 'xl' }}
                    mt={{ base: '1rem' }}
                  >
                    {testimonials.map((testimonial) => (
                      <Stack key={testimonial.name} gap="xs" align="center">
                        <Group gap={'xs'}>
                          <Suspense fallback={<Avatar radius={'xl'} />}>
                            <TestimonialAvatar
                              handle={testimonial.handle}
                              name={testimonial.name}
                            />
                          </Suspense>
                          <Text fw={600} fz="lg">
                            {testimonial.name}
                          </Text>
                        </Group>
                        <Anchor
                          href={testimonial.postUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          underline="never"
                          p="md"
                          style={{
                            borderRadius: 'var(--mantine-radius-md)',
                            background:
                              'radial-gradient(50% 50% at 50% 50%, light-dark(#EFFFD8, rgba(30, 77, 217, 0.12)) 0%, transparent 100%)',
                          }}
                        >
                          <Text fs={'italic'} fw={500} c={'lime'} ta={'center'}>
                            {testimonial.quote}
                          </Text>
                        </Anchor>
                      </Stack>
                    ))}
                  </SimpleGrid>
                </Stack>
              </Stack>
            </Stack>
          </Stack>
        </Container>
      </Center>

      <Footer />
    </Fragment>
  );
}
