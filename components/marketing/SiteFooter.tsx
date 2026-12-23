import Link from "next/link";
import { Brand } from "@/components/Brand";
import { PRODUCT_LINKS } from "./links";

export function SiteFooter() {
  return (
    <footer className="site-footer pad">
      <Brand />
      <nav aria-label="Footer">
        {PRODUCT_LINKS.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
        <Link href="/login">Sign in</Link>
        <Link href="/sign-up">Create an account</Link>
      </nav>
    </footer>
  );
}
