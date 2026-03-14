import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getProjects, getCustomers } from "../firebase/firestore";
import { PROJECT_STATUS } from "../lib/constants";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import CustomerForm from "../components/customers/CustomerForm";
import ProjectForm from "../components/projects/ProjectForm";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "../components/ui/chart";
import { BarChart, Bar, XAxis, CartesianGrid } from "recharts";
import {
  FolderKanban,
  Users,
  DollarSign,
  ClipboardList,
  Plus,
  UserPlus,
  ChevronRight,
  Zap,
} from "lucide-react";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const statusConfig = {
  [PROJECT_STATUS.DRAFT]: {
    label: "Draft",
    className: "bg-muted text-muted-foreground",
  },
  [PROJECT_STATUS.ACTIVE]: {
    label: "Active",
    className: "bg-blue-100 text-blue-700",
  },
  [PROJECT_STATUS.ON_HOLD]: {
    label: "On Hold",
    className: "bg-yellow-100 text-yellow-700",
  },
  [PROJECT_STATUS.COMPLETED]: {
    label: "Completed",
    className: "bg-green-100 text-green-700",
  },
};

const chartConfig = {
  revenue: {
    label: "Revenue",
    color: "var(--primary)",
  },
};

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [showProjectForm, setShowProjectForm] = useState(false);

  const fetchData = async () => {
    try {
      const [p, c] = await Promise.all([
        getProjects(user.uid),
        getCustomers(user.uid),
      ]);
      setProjects(p);
      setCustomers(c);
    } catch (err) {
      console.error("Dashboard fetch failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const activeProjects = projects.filter(
    (p) => p.status === PROJECT_STATUS.ACTIVE,
  );
  const draftProjects = projects.filter(
    (p) => p.status === PROJECT_STATUS.DRAFT,
  );
  const completedProjects = projects.filter(
    (p) => p.status === PROJECT_STATUS.COMPLETED,
  );
  const totalRevenue = completedProjects.reduce(
    (sum, p) => sum + (p.totalCost || 0),
    0,
  );
  const recentProjects = [...projects].slice(0, 5);

  const revenueData = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(
      new Date().getFullYear(),
      new Date().getMonth() - 5 + i,
      1,
    );
    const month = d.getMonth();
    const year = d.getFullYear();
    const revenue = completedProjects
      .filter((p) => {
        const date = p.updatedAt?.toDate
          ? p.updatedAt.toDate()
          : new Date(p.updatedAt);
        return date.getMonth() === month && date.getFullYear() === year;
      })
      .reduce((sum, p) => sum + (p.totalCost || 0), 0);
    return { month: MONTHS[month], revenue };
  });

  const hasRevenue = revenueData.some((d) => d.revenue > 0);

  if (loading)
    return <div className="text-muted-foreground text-sm">Loading...</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Welcome back, {user?.displayName?.split(" ")[0] || "there"} 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            Here's what's happening with your projects
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="gap-2 flex-1 sm:flex-none"
            onClick={() => setShowCustomerForm(true)}
          >
            <UserPlus size={14} /> New customer
          </Button>
          <Button className="gap-2 flex-1 sm:flex-none" onClick={() => setShowProjectForm(true)}>
            <Plus size={14} /> New project
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Active projects",
            value: activeProjects.length,
            icon: FolderKanban,
            color: "bg-blue-100",
            iconColor: "text-blue-600",
            onClick: () => navigate("/projects?status=active"),
          },
          {
            label: "Pending drafts",
            value: draftProjects.length,
            icon: ClipboardList,
            color: "bg-muted",
            iconColor: "text-muted-foreground",
            onClick: () => navigate("/projects?status=draft"),
          },
          {
            label: "Total customers",
            value: customers.length,
            icon: Users,
            color: "bg-primary/10",
            iconColor: "text-primary",
            onClick: () => navigate("/customers"),
          },
          {
            label: "Total revenue",
            value: `$${totalRevenue.toLocaleString()}`,
            icon: DollarSign,
            color: "bg-green-100",
            iconColor: "text-green-600",
            onClick: null,
          },
        ].map(({ label, value, icon: Icon, color, iconColor, onClick }) => (
          <Card
            key={label}
            onClick={onClick}
            className={onClick ? "cursor-pointer hover:shadow-md transition-shadow" : ""}
          >
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="text-3xl font-bold text-foreground mt-1">
                    {value}
                  </p>
                </div>
                <div
                  className={`w-10 h-10 rounded-full ${color} flex items-center justify-center`}
                >
                  <Icon size={18} className={iconColor} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Chart + Side panels */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Revenue — last 6 months</CardTitle>
            <CardDescription>Based on completed projects</CardDescription>
          </CardHeader>
          <CardContent>
            {!hasRevenue ? (
              <div className="h-[180px] flex items-center justify-center">
                <p className="text-sm text-muted-foreground">
                  No completed projects yet
                </p>
              </div>
            ) : (
              <ChartContainer config={chartConfig} className="h-[180px] w-full">
                <BarChart
                  data={revenueData}
                  margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
                >
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tick={{ fontSize: 12 }}
                  />
                  <ChartTooltip
                    cursor={false}
                    content={
                      <ChartTooltipContent
                        formatter={(value) => [
                          `$${value.toLocaleString()}`,
                          "Revenue",
                        ]}
                      />
                    }
                  />
                  <Bar
                    dataKey="revenue"
                    fill="var(--color-revenue)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        {/* Right column */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Drafts pending</CardTitle>
              <span className="text-xs text-muted-foreground">
                {draftProjects.length} total
              </span>
            </CardHeader>
            <CardContent className="space-y-2">
              {draftProjects.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No pending drafts
                </p>
              ) : (
                draftProjects.slice(0, 4).map((project) => (
                  <div
                    key={project.id}
                    onClick={() => navigate(`/projects/${project.id}`)}
                    className="flex items-center justify-between p-2.5 rounded-md hover:bg-accent cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {project.title}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {project.customerName}
                      </p>
                    </div>
                    <Zap
                      size={14}
                      className="text-primary flex-shrink-0 ml-2"
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Recent customers</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs gap-1"
                onClick={() => navigate("/customers")}
              >
                View all <ChevronRight size={14} />
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {customers.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No customers yet
                </p>
              ) : (
                customers.slice(0, 3).map((customer) => (
                  <div
                    key={customer.id}
                    onClick={() => navigate(`/customers/${customer.id}`)}
                    className="flex items-center gap-3 p-2.5 rounded-md hover:bg-accent cursor-pointer transition-colors"
                  >
                    <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold flex-shrink-0">
                      {customer.name[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {customer.name}
                      </p>
                      {customer.phone && (
                        <p className="text-xs text-muted-foreground truncate">
                          {customer.phone}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Projects */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Recent projects</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs gap-1"
            onClick={() => navigate("/projects")}
          >
            View all <ChevronRight size={14} />
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {recentProjects.length === 0 ? (
            <div className="text-center py-8">
              <FolderKanban
                size={32}
                className="text-muted-foreground mx-auto mb-2"
              />
              <p className="text-sm text-muted-foreground">No projects yet</p>
              <Button
                size="sm"
                className="mt-3"
                onClick={() => setShowProjectForm(true)}
              >
                Create your first project
              </Button>
            </div>
          ) : (
            recentProjects.map((project) => {
              const status =
                statusConfig[project.status] ||
                statusConfig[PROJECT_STATUS.DRAFT];
              return (
                <div
                  key={project.id}
                  onClick={() => navigate(`/projects/${project.id}`)}
                  className="flex items-center justify-between p-3 rounded-md hover:bg-accent cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center">
                      <FolderKanban size={14} className="text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {project.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {project.customerName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${status.className}`}
                    >
                      {status.label}
                    </span>
                    <span className="hidden sm:block text-xs font-medium">
                      ${(project.totalCost || 0).toFixed(0)}
                    </span>
                    <ChevronRight size={14} className="text-muted-foreground" />
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Dialogs */}
      <Dialog open={showCustomerForm} onOpenChange={setShowCustomerForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add customer</DialogTitle>
          </DialogHeader>
          <CustomerForm
            onSuccess={() => {
              setShowCustomerForm(false);
              fetchData();
            }}
            onCancel={() => setShowCustomerForm(false)}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={showProjectForm} onOpenChange={setShowProjectForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New project</DialogTitle>
          </DialogHeader>
          <ProjectForm
            onSuccess={() => {
              setShowProjectForm(false);
              fetchData();
            }}
            onCancel={() => setShowProjectForm(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
