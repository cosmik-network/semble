'use client';
import Link from 'next/link';
import classes from './global.module.css';
import lightboxClasses from './lightbox.module.css';
import { SUBTLE_OVERLAY_PROPS } from './overlays';

import {
  createTheme,
  Avatar,
  Button,
  CheckboxIndicator,
  Indicator,
  MenuItem,
  Modal,
  NavLink,
  Spoiler,
  TabsTab,
  Tooltip,
  Text,
  Combobox,
  Drawer,
  Notification,
  Menu,
  SegmentedControl,
  Anchor,
  Popover,
} from '@mantine/core';
import { Lightbox } from '@mantine/lightbox';

export const theme = createTheme({
  primaryShade: {
    light: 6,
    dark: 6,
  },
  primaryColor: 'tangerine',
  // Off-black instead of Mantine's `#000`; drives --mantine-color-text/-bright.
  black: '#1c1917',
  colors: {
    tangerine: [
      '#fff1e2',
      '#ffe1cc',
      '#ffc29a',
      '#ffa164',
      '#fe8537',
      '#fe731a',
      '#ff6400',
      '#e45800',
      '#cb4d00',
      '#b14000',
    ],
    stone: [
      '#fafaf9',
      '#f5f5f4',
      '#e7e5e4',
      '#d6d3d1',
      '#a8a29e',
      '#78716c',
      '#57534e',
      '#44403c',
      '#292524',
      '#0c0a09',
    ],
    blue: [
      '#e3faff',
      '#cff0fe',
      '#a2dff8',
      '#72cdf3',
      '#4cbdef',
      '#35b4ed',
      '#23afed',
      '#109eda',
      '#0088be',
      '#0076a8',
    ],
    grape: [
      '#ffe8ff',
      '#fdceff',
      '#f79bff',
      '#f164ff',
      '#ec36ff',
      '#ea25ff',
      '#e803ff',
      '#ce00e4',
      '#b800cc',
      '#a000b3',
    ],
  },
  fontFamily:
    'Hanken Grotesk, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji',
  defaultRadius: 'md',
  spacing: {
    xxs: '5px',
  },
  components: {
    Button: Button.extend({
      defaultProps: {
        radius: 'xl',
      },
      // Custom `inverse` variant: fill inverts with the color scheme
      // (dark bg / light text in light mode, and the reverse in dark mode),
      // mirroring what `c="bright"` does for text.
      vars: (_theme, props) => {
        if (props.variant === 'inverse') {
          return {
            root: {
              '--button-bg': 'var(--mantine-color-bright)',
              '--button-hover': 'var(--mantine-color-bright)',
              '--button-color': 'var(--mantine-color-body)',
              // Same computed border-width as the built-in variants (which
              // render `1px solid transparent`) so toggling a button between
              // variants doesn't shift its width.
              '--button-bd':
                'calc(0.0625rem * var(--mantine-scale)) solid transparent',
            },
          };
        }
        return { root: {} };
      },
    }),
    NavLink: NavLink.extend({
      styles: (theme) => ({
        root: { borderRadius: theme.radius.md },
        label: {
          fontSize: theme.fontSizes.md,
          fontWeight: 600,
        },
      }),
    }),
    Avatar: Avatar.extend({
      defaultProps: {
        radius: 'md',
      },
    }),
    Menu: Menu.extend({
      defaultProps: {
        radius: 'lg',
      },
    }),
    MenuItem: MenuItem.extend({
      defaultProps: {
        fz: 'md',
        fw: 600,
      },
    }),
    Anchor: Anchor.extend({
      defaultProps: {
        component: Link,
      },
    }),
    CheckboxIndicator: CheckboxIndicator.extend({
      defaultProps: {
        radius: 'xl',
      },
    }),
    Modal: Modal.extend({
      defaultProps: {
        radius: 'lg',
        transitionProps: { transition: 'pop' },
        overlayProps: SUBTLE_OVERLAY_PROPS,
      },
    }),
    Drawer: Drawer.extend({
      defaultProps: {
        overlayProps: SUBTLE_OVERLAY_PROPS,
      },
    }),
    Spoiler: Spoiler.extend({
      styles: {
        control: {
          color: 'var(--mantine-color-dimmed)',
          fontWeight: 600,
        },
      },
    }),
    TabsTab: TabsTab.extend({
      defaultProps: {
        fw: 600,
        fz: 'md',
      },
    }),
    Tooltip: Tooltip.extend({
      defaultProps: {
        position: 'top-start',
        openDelay: 500,
      },
    }),
    Title: Text.extend({
      styles: {
        root: {
          wordBreak: 'break-word',
        },
      },
    }),
    Text: Text.extend({
      styles: {
        root: {
          wordBreak: 'break-word',
        },
      },
    }),
    // Rounded like Menu; Select and the other inputs build their dropdowns
    // from Combobox, so they take this too
    Combobox: Combobox.extend({
      defaultProps: {
        radius: 'lg',
        classNames: {
          option: classes.option,
        },
      },
    }),
    Popover: Popover.extend({
      defaultProps: {
        radius: 'lg',
      },
    }),
    Indicator: Indicator.extend({
      styles: {
        indicator: {
          zIndex: 0,
        },
      },
    }),
    Notification: Notification.extend({
      defaultProps: {
        radius: 'lg',
        withBorder: true,
        withCloseButton: true,
      },
    }),
    Lightbox: Lightbox.extend({
      defaultProps: {
        closeOnClickOutside: true,
      },
      classNames: {
        root: lightboxClasses.root,
        overlay: lightboxClasses.overlay,
        toolbar: lightboxClasses.toolbar,
        toolbarButton: lightboxClasses.toolbarButton,
        navigation: lightboxClasses.navigation,
        navigationButton: lightboxClasses.navigationButton,
        slide: lightboxClasses.slide,
        counter: lightboxClasses.counter,
        caption: lightboxClasses.caption,
      },
    }),
    SegmentedControl: SegmentedControl.extend({
      defaultProps: {
        withItemsBorders: false,
        radius: 'lg',
      },
      styles: {
        root: {
          zIndex: 0,
        },
      },
    }),
  },
});
