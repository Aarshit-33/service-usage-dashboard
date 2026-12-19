import Image from "next/image";
import { useEffect, useState } from "react";
import { Clock3, Database, Layers3, LayoutGrid, Moon, Sun } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Issue } from "@/lib/normalize";
import { shortDate } from "@/lib/format";

export function Header({ issues, latest }: { issues: Issue[]; latest: string }) {
  const [dark, setDark] = useState(() => {
    try {
      return window.localStorage.getItem("pulse-theme") === "dark";
    } catch {
      return false;
    }
  });
  const [inTable, setInTable] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      window.localStorage.setItem("pulse-theme", dark ? "dark" : "light");
    } catch {
      // The theme switch still works when storage is disabled.
    }
  }, [dark]);

  useEffect(() => {
    const handleScroll = () => {
      const table = document.getElementById("services");
      const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      setInTable(
        Boolean(table && (table.getBoundingClientRect().top <= 125 || (window.scrollY > 0 && atEnd))),
      );
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const item =
    "flex items-center justify-center gap-2 h-full text-sm font-medium transition-colors hover:text-primary";
  const active =
    "relative text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary";
  return (
    <header className="sticky top-0 z-20 border-b bg-background">
      <div className="shell flex flex-wrap items-center">
        <a
          href="#overview"
          className="mr-9 flex h-16 items-center gap-2.5 text-[23px] font-bold tracking-[-.05em] lg:mr-12"
        >
          <Image src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/icon.svg`} alt="" width={33} height={33} unoptimized />
          Pulse
        </a>
        <nav
          aria-label="Main"
          className="order-last flex h-11 w-full justify-between gap-3 text-muted-foreground md:order-none md:h-[68px] md:w-auto md:gap-7 lg:gap-8"
        >
          <a
            href="#overview"
            className={cn(item, !inTable && active)}
            aria-current={!inTable ? "location" : undefined}
          >
            <LayoutGrid className="size-4 max-[380px]:hidden" />
            Overview
          </a>
          <a
            href="#services"
            className={cn(item, inTable && active)}
            aria-current={inTable ? "location" : undefined}
          >
            <Layers3 className="size-4 max-[380px]:hidden" />
            Services
          </a>
          <Dialog>
            <DialogTrigger className={item}>
              <Database className="size-4 max-[380px]:hidden" />
              Data quality
              {issues.length > 0 && (
                <span className="grid min-w-5 place-items-center rounded-md bg-muted px-1 text-xs leading-5">
                  {issues.length}
                </span>
              )}
            </DialogTrigger>
            <DialogContent className="max-h-[88dvh] overflow-auto rounded-2xl">
              <DialogHeader>
                <DialogTitle>Data quality</DialogTitle>
                <DialogDescription>
                  {issues.length} notices across the full dataset. Missing measurements are never treated
                  as zero.
                </DialogDescription>
              </DialogHeader>
              <ul className="divide-y text-sm">
                {issues.map(({ date, service, message }, i) => (
                  <li key={i} className="py-3">
                    <p className="mb-1 flex items-center justify-between font-semibold">
                      {service}
                      <span className="text-xs font-normal text-muted-foreground">
                        {date && shortDate(date, true)}
                      </span>
                    </p>
                    <p className="text-muted-foreground">{message}</p>
                  </li>
                ))}
              </ul>
            </DialogContent>
          </Dialog>
        </nav>
        <div className="ml-auto flex items-center gap-3 text-muted-foreground lg:gap-5">
          <span className="flex items-center gap-2 text-[13px]">
            <Clock3 className="size-4 max-[365px]:hidden" />
            <span>
              <span className="hidden lg:inline">Data through </span>
              {shortDate(latest, true)}
            </span>
          </span>
          <span className="h-5 border-l" />
          <Button
            variant="ghost"
            size="icon"
            className="-mx-2 size-11"
            aria-label={dark ? "Use light theme" : "Use dark theme"}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun className="size-[19px]" /> : <Moon className="size-[19px]" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
