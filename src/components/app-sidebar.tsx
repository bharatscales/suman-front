import {
  Home,
  Building2,
  User2,
  LucidePower,
  UserCheck,
  Sun,
  Moon,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  X,
  PersonStanding,
  Factory,
  Box,
  BarChart3,
  ScrollText,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { getCurrentUser } from "@/lib/user-api";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import logo from "../assets/logo.svg";
import { ledgerMenuBlocks, rmReportBlocks } from "@/pages/home/constants";

interface MenuItem {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  adminOnly?: boolean;
}

const items: MenuItem[] = [
  {
    title: "Home",
    icon: Home,
    path: "/home",
  },
];

const manufacturingItems: MenuItem[] = [
  {
    title: "Purchase",
    icon: Box,
    path: "/manufacturing/stock-entry",
  },
  {
    title: "Work Order",
    icon: Factory,
    path: "/manufacturing/work-order",
  },
  {
    title: "Job Card",
    icon: PersonStanding,
    path: "/manufacturing/job-card",
  },
];

const masterItems: MenuItem[] = [
  {
    title: "Users",
    icon: UserCheck,
    path: "/users",
  },
  {
    title: "Item",
    icon: Building2,
    path: "/masters/item",
  },
  {
    title: "Party",
    icon: Building2,
    path: "/masters/party",
  },
  {
    title: "Templates",
    icon: Building2,
    path: "/masters/template",
  },
  {
    title: "Machine",
    icon: Building2,
    path: "/masters/machine",
  },
  {
    title: "Operator",
    icon: Building2,
    path: "/masters/operator",
  },
];

export function AppSidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { setOpenMobile, state, toggleSidebar } = useSidebar();
  const [currentUser, setCurrentUser] = useState<{
    username: string;
    role: string;
    department?: string;
  } | null>(null);

  const [isMastersOpen, setIsMastersOpen] = useState(false);
  const [isReportsOpen, setIsReportsOpen] = useState(false);
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const handleNavigation = (path: string) => {
    navigate(path);
  };

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const isReportsSectionActive = location.pathname.startsWith("/manufacturing/reports");
  const isLedgerSectionActive = location.pathname.startsWith("/manufacturing/ledger");
  const isStockUser =
    currentUser?.role === "user" &&
    (currentUser?.department?.toLowerCase() === "stock" || currentUser?.department === "Stock");

  const isPrintingUser =
    currentUser?.role === "user" &&
    (currentUser?.department?.toLowerCase() === "printing" || currentUser?.department === "Printing");

  const isFloorUser =
    currentUser?.role === "user" &&
    (currentUser?.department?.toLowerCase() === "floor" || currentUser?.department === "Floor");

  const isInspectUser =
    currentUser?.role === "user" &&
    (currentUser?.department?.toLowerCase() === "inspection" || currentUser?.department === "Inspection");

  const toggleMasters = () => {
    setIsMastersOpen(!isMastersOpen);
  };

  const toggleReports = () => {
    setIsReportsOpen(!isReportsOpen);
  };

  const toggleLedger = () => {
    setIsLedgerOpen(!isLedgerOpen);
  };

  useEffect(() => {
    if (state === "collapsed") {
      setIsMastersOpen(false);
      setIsReportsOpen(false);
      setIsLedgerOpen(false);
    }
  }, [state]);

  useEffect(() => {
    if (location.pathname.startsWith("/manufacturing/reports")) {
      setIsReportsOpen(true);
    }
  }, [location.pathname]);
  useEffect(() => {
    if (location.pathname.startsWith("/manufacturing/ledger")) {
      setIsLedgerOpen(true);
    }
  }, [location.pathname]);
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const user = await getCurrentUser();
        setCurrentUser({
          username: user.username,
          role: user.role,
          department: user.department,
        });
      } catch (error) {
        console.error("Error fetching current user:", error);
        setCurrentUser({
          username: "User",
          role: "user",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchCurrentUser();
  }, []);

  const showReportsShortcut = !isPrintingUser && !isInspectUser;

  if (isLoading) {
    return (
      <Sidebar
        collapsible="icon"
        className="border-r border-gray-200 dark:border-gray-800"
      >
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild className="min-h-15">
                <a>
                  <img
                    src={logo}
                    alt="Production ERP Logo"
                    className="h-8 w-8"
                  />
                  <div>
                    <h1 className="text-sm font-bold text-gray-900 dark:text-white">
                      PRODUCTION ERP
                    </h1>
                  </div>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>

          <div className="md:hidden absolute top-4 right-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setOpenMobile(false)}
              className="h-8 w-8 p-0 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </SidebarHeader>
        <div className="flex items-center justify-center p-4">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900 dark:border-white"></div>
        </div>
      </Sidebar>
    );
  }

  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-gray-200 dark:border-gray-800"
    >
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild className="min-h-15">
              <a>
                <img
                  src={logo}
                  alt="Production ERP Logo"
                  className="h-8 w-8"
                />
                <div>
                  <h1 className="text-sm font-bold text-gray-900 dark:text-white">
                    PRODUCTION ERP
                  </h1>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <div className="md:hidden absolute top-4 right-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setOpenMobile(false)}
            className="h-8 w-8 p-0 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Application</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items
                .filter((item) => {
                  if (isInspectUser && item.path === "/home") return false;
                  if (item.adminOnly && currentUser?.role !== "admin" && currentUser?.role !== "superuser") {
                    return false;
                  }
                  return true;
                })
                .map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    isActive={isActive(item.path)}
                    onClick={() => handleNavigation(item.path)}
                  >
                    {item.path === "/home" && <Home className="mr-2 h-4 w-4" />}
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="px-4 py-2">
          <div className="h-px bg-gray-200 dark:bg-gray-700"></div>
        </div>

        {!isFloorUser && (
        <SidebarGroup>
          <SidebarGroupLabel>Manufacturing</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {manufacturingItems
                .filter((item) => {
                  if (isStockUser) {
                    return item.title === "Purchase";
                  }
                  if (isPrintingUser && item.title === "Purchase") {
                    return false;
                  }
                  if (isInspectUser) {
                    return item.title === "Work Order" || item.title === "Job Card";
                  }
                  return true;
                })
                .map((item) => (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  isActive={isActive(item.path)}
                  onClick={() => handleNavigation(item.path)}
                >
                  <item.icon />
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              ))}
              {showReportsShortcut && (
                <>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      onClick={toggleReports}
                      className="w-full justify-between"
                      isActive={isReportsSectionActive}
                    >
                      <div className="flex items-center">
                        <BarChart3 className="h-4 w-4 mr-2" />
                        <span>Reports</span>
                      </div>
                      {isReportsOpen ? (
                        <ChevronDown className="h-4 w-4 shrink-0" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0" />
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>

                  {isReportsOpen && (
                    <>
                      <SidebarMenuItem>
                        <SidebarMenuButton
                          className="w-full pl-8"
                          isActive={location.pathname === "/manufacturing/reports"}
                          onClick={() => handleNavigation("/manufacturing/reports")}
                        >
                          <span className="text-muted-foreground">Overview</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                      {rmReportBlocks.map((r) => (
                        <SidebarMenuItem key={r.path}>
                          <SidebarMenuButton
                            className="w-full pl-8"
                            isActive={isActive(r.path)}
                            onClick={() => handleNavigation(r.path)}
                          >
                            <span>{r.label}</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </>
                  )}

                  <SidebarMenuItem>
                    <SidebarMenuButton
                      onClick={toggleLedger}
                      className="w-full justify-between"
                      isActive={isLedgerSectionActive}
                    >
                      <div className="flex items-center">
                        <ScrollText className="h-4 w-4 mr-2" />
                        <span>Ledger</span>
                      </div>
                      {isLedgerOpen ? (
                        <ChevronDown className="h-4 w-4 shrink-0" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0" />
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>

                  {isLedgerOpen && (
                    <>
                      {ledgerMenuBlocks.map((r) => (
                        <SidebarMenuItem key={r.path}>
                          <SidebarMenuButton
                            className="w-full pl-8"
                            isActive={isActive(r.path)}
                            onClick={() => handleNavigation(r.path)}
                          >
                            <span>{r.label}</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </>
                  )}
                </>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        )}

        <div className="px-4 py-2">
          <div className="h-px bg-gray-200 dark:bg-gray-700"></div>
        </div>
        {(currentUser?.role === "admin" || currentUser?.role === "superuser" || isStockUser) && (
        <SidebarGroup>
          <SidebarGroupLabel>Masters</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={toggleMasters}
                  className="w-full justify-between"
                >
                  <div className="flex items-center">
                    <Building2 className="h-4 w-4 mr-2" />
                    <span>Masters</span>
                  </div>
                  {isMastersOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>

              {isMastersOpen && (
                <div className="ml-4 space-y-1">
                  {masterItems
                    .filter((item) => {
                      if (isStockUser) {
                        return item.title === "Item" || item.title === "Party";
                      }
                      if (currentUser?.role === "admin" && (item.title === "Users" || item.title === "Templates")) {
                        return false;
                      }
                      if (currentUser?.role === "user" && item.title === "Users") {
                        return false;
                      }
                      return true;
                    })
                    .map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        isActive={isActive(item.path)}
                        onClick={() => handleNavigation(item.path)}
                        className="w-full pl-8"
                      >
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </div>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        )}

      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={toggleSidebar}
              className={`w-full ${state === "collapsed" ? "justify-center" : ""}`}
            >
              <PanelLeftClose className="h-4 w-4" />
              {state !== "collapsed" && <span>Collapse</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton className="min-h-15">
                <User2 />
                <div>
                  <div>
                    <span>{currentUser?.username || "Loading..."}</span>
                  </div>
                  <div>
                    <span className="text-zinc-400 capitalize">
                      {currentUser?.role || "Loading..."}
                    </span>
                  </div>
                </div>
            </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start">
                <DropdownMenuItem
                  onSelect={(event) => {
                    event.preventDefault();
                    toggleTheme();
                  }}
                >
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                  <span>
                    Switch to {theme === "dark" ? "light" : "dark"} mode
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={(event) => {
                    event.preventDefault();
                    logout();
                  }}
                >
                  <LucidePower className="h-4 w-4" />
                  <span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
