import * as React from "react"
import { Link, useLocation } from "wouter"
import { 
  Activity, 
  Pill, 
  Users, 
  BedDouble, 
  UserRound, 
  Clock, 
  BellRing,
  LogOut
} from "lucide-react"
import { cn } from "@/lib/utils"

const navigation = [
  { name: 'Dashboard', href: '/', icon: Activity },
  { name: 'Medicines', href: '/medicines', icon: Pill },
  { name: 'Patients', href: '/patients', icon: Users },
  { name: 'Beds', href: '/beds', icon: BedDouble },
  { name: 'Staff', href: '/staff', icon: UserRound },
  { name: 'Attendance', href: '/attendance', icon: Clock },
  { name: 'Alerts', href: '/alerts', icon: BellRing },
]

export function Sidebar() {
  const [location] = useLocation()

  return (
    <div className="flex h-full w-64 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <div className="flex h-16 shrink-0 items-center px-6 border-b border-sidebar-border gap-3">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground">
          <Activity className="h-5 w-5" />
        </div>
        <span className="font-bold tracking-tight text-lg leading-tight">
          SmartPHC
        </span>
      </div>
      
      <div className="flex flex-1 flex-col overflow-y-auto pt-6 pb-4">
        <nav className="flex-1 space-y-1 px-4">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  isActive 
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium' 
                    : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground',
                  'group flex items-center px-3 py-2.5 text-sm rounded-md transition-all duration-200'
                )}
              >
                <item.icon
                  className={cn(
                    isActive ? 'text-sidebar-accent-foreground' : 'text-sidebar-foreground/50 group-hover:text-sidebar-foreground/80',
                    'mr-3 h-5 w-5 flex-shrink-0 transition-colors'
                  )}
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>
      
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-sidebar-accent/50 cursor-pointer transition-colors text-sidebar-foreground/70 hover:text-sidebar-foreground">
          <div className="w-8 h-8 rounded-full bg-sidebar-accent flex items-center justify-center text-xs font-medium border border-sidebar-border">
            MO
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-medium truncate">Dr. Sharma</p>
            <p className="text-xs truncate opacity-70">Medical Officer</p>
          </div>
          <LogOut className="h-4 w-4 opacity-50" />
        </div>
      </div>
    </div>
  )
}
