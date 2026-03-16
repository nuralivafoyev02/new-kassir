import { Link, useLocation } from "wouter";
import { LayoutDashboard, ListOrdered, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTelegram } from "@/hooks/use-telegram";

export function BottomNav() {
  const [location] = useLocation();
  const { hapticLight } = useTelegram();

  const navItems = [
    { href: "/", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/add", icon: PlusCircle, label: "Add", isPrimary: true },
    { href: "/history", icon: ListOrdered, label: "History" },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 px-6 pb-6 pt-4 bg-gradient-to-t from-background via-background/95 to-transparent pointer-events-none">
      <nav className="glass-panel rounded-2xl flex items-center justify-between px-2 py-2 max-w-sm mx-auto pointer-events-auto shadow-primary/10">
        {navItems.map((item) => {
          const isActive = location === item.href;
          const Icon = item.icon;

          if (item.isPrimary) {
            return (
              <Link key={item.href} href={item.href} onClick={hapticLight}>
                <div className="relative -top-6 flex flex-col items-center">
                  <div className={cn(
                    "w-14 h-14 rounded-full flex items-center justify-center text-primary-foreground shadow-lg transition-transform active:scale-95 duration-200",
                    isActive ? "bg-primary shadow-primary/50" : "bg-primary/90 shadow-primary/30"
                  )}>
                    <Icon className="w-7 h-7" />
                  </div>
                </div>
              </Link>
            );
          }

          return (
            <Link key={item.href} href={item.href} onClick={hapticLight} className="flex-1">
              <div className="flex flex-col items-center py-2 transition-colors duration-200">
                <Icon className={cn("w-6 h-6 mb-1", isActive ? "text-primary" : "text-muted-foreground")} />
                <span className={cn("text-[10px] font-medium", isActive ? "text-primary" : "text-muted-foreground")}>
                  {item.label}
                </span>
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
