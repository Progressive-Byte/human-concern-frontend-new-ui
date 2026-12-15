import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

const AuthLayout = ({ children }) => {
  return (
    <div
      className="flex items-center justify-center bg-[url('/images/bg/registration-bg.png')] bg-cover bg-center bg-no-repeat px-4 py-8"
      style={{ minHeight: "calc(100dvh / var(--hc-site-zoom))" }}
    >
      <Card className="w-full max-w-[480px]">
        <CardHeader>
          <Link href="/" className="inline-flex w-fit items-center">
            <Image
              src="/icons/hcu-icon.png"
              alt="Human Concern USA"
              width={860}
              height={216}
              className="h-14 w-auto object-contain"
            />
          </Link>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
};

export default AuthLayout;
