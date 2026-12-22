'use client';

import React, { createContext, use, useEffect, useState } from 'react';
import { NAVBAR_DESKTOP_COOKIE } from '@/lib/consts/navbar';

const ONE_YEAR = 60 * 60 * 24 * 365;

interface NavbarContext {
  mobileOpened: boolean;
  desktopOpened: boolean;
  toggleMobile: () => void;
  toggleDesktop: () => void;
}

const NavbarContext = createContext<NavbarContext>({
  mobileOpened: false,
  desktopOpened: true,
  toggleMobile: () => {},
  toggleDesktop: () => {},
});

interface Props {
  children: React.ReactNode;
  initialDesktopOpened: boolean;
}

export function NavbarProvider(props: Props) {
  const [mobileOpened, setMobileOpened] = useState(false);
  const [desktopOpened, setDesktopOpened] = useState(
    props.initialDesktopOpened,
  );

  // Runs on mount too: Safari expires script-set cookies after 7 days
  useEffect(() => {
    document.cookie = `${NAVBAR_DESKTOP_COOKIE}=${desktopOpened}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
  }, [desktopOpened]);

  const toggleMobile = () => setMobileOpened((o) => !o);
  const toggleDesktop = () => setDesktopOpened((o) => !o);

  return (
    <NavbarContext
      value={{ mobileOpened, desktopOpened, toggleMobile, toggleDesktop }}
    >
      {props.children}
    </NavbarContext>
  );
}

export function useNavbarContext() {
  const context = use(NavbarContext);

  if (!context) {
    throw new Error('useNavbarContext must be used within a NavbarProvider');
  }

  return context;
}
