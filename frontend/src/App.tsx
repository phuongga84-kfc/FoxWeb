import foxLogo from './assets/fox-logo.png';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  Check,
  ChevronDown,
  ExternalLink,
  FileSpreadsheet,
  HandCoins,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Routes,
  Route,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Overview } from "./dashboard/Overview";
import { WorkspaceHeader } from "./dashboard/WorkspaceHeader";
import { StudentTable } from "./dashboard/StudentTable";
import { api } from "./api";
import { Classroom, fields, Student, User } from "./types";
const FundsWorkspace = lazy(() => import("./FundsWorkspace"));
const LegalPage = lazy(() => import("./LegalPages"));

const AuthScreen = lazy(() => import("./AuthScreen"));
const AdminAccounts = lazy(() => import("./AdminAccounts"));
const AccountSettings = lazy(() => import("./AccountSettings"));
const AccountSecurity = lazy(() => import("./AccountSecurity"));
import type { Session } from "./types";
import { AsyncButton, Spinner, LoadingState } from "./Loading";
const initialSession = (() => {
  try {
    return JSON.parse(
      localStorage.getItem("foxlabs-session") || "null",
    ) as Session | null;
  } catch {
    return null;
  }
})();
const emptyStudent = {
  studentCode: "",
  fullName: "",
  dateOfBirth: "",
  address: "",
  phone: "",
  email: "",
  gender: "",
  ethnicity: "",
  position: "",
};

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingState label="Đang tải màn hình…" />}>
        <Routes>
          <Route path="*" element={<AppContent />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

function AppContent() {
  const [session, setSession] = useState<Session | null>(initialSession);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [roster, setRoster] = useState<{
    classId: string;
    students: Student[];
  } | null>(null);
  const students = roster?.classId === selected ? roster.students : [];
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [classesLoading, setClassesLoading] = useState(Boolean(initialSession));
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [visible, setVisible] = useState<string[]>([
    "studentCode",
    "fullName",
    "dateOfBirth",
    "phone",
    "email",
  ]);
  const [accounts, setAccounts] = useState<User[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    localStorage.getItem("foxlabs-theme") === "dark" ? "dark" : "light",
  );
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [modal, setModal] = useState<"class" | "student" | "invite" | null>(
    null,
  );
  const [editing, setEditing] = useState<Student | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [classError, setClassError] = useState(false);
  const [studentError, setStudentError] = useState(false);
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menuOpen]);
  const isOverview = pathname === "/";
  const isRoster = pathname === "/sinh-vien";
  const isFundPage = pathname === "/quylop";
  const isAdminPage = pathname === "/admin";
  const isAccountPage = pathname === "/account";
  const current = classes.find((item) => item._id === selected);
  const isAdmin = session?.user.role === "ADMIN";
  const token = session?.accessToken;
  const selectedFields = useMemo(
    () => fields.filter((field) => visible.includes(field.key)),
    [visible],
  );

  const classRequest = useRef(0);
  const studentRequest = useRef(0);
  const loadClasses = async (keep = selected) => {
    const request = ++classRequest.current;
    if (!token) {
      setClassesLoading(false);
      return;
    }
    setClassesLoading(true);
    setClassError(false);
    try {
      const list = await api<Classroom[]>("/classes", token);
      if (request !== classRequest.current) return;
      setClasses(list);
      const nextSelected =
        keep && list.some((item) => item._id === keep)
          ? keep
          : list[0]?._id || "";
      setSelected(nextSelected);
    } catch (e) {
      if (request === classRequest.current) {
        setClassError(true);
        fail(e);
      }
    } finally {
      if (request === classRequest.current) setClassesLoading(false);
    }
  };
  const loadStudents = async () => {
    const request = ++studentRequest.current;
    if (!token || !selected || !isRoster) return;
    setStudentsLoading(true);
    setStudentError(false);
    try {
      const result = await api<Student[]>(
        `/classes/${selected}/students?search=${encodeURIComponent(search)}`,
        token,
      );
      if (request === studentRequest.current)
        setRoster({ classId: selected, students: result });
    } catch (e) {
      if (request === studentRequest.current) {
        setStudentError(true);
        fail(e);
      }
    } finally {
      if (request === studentRequest.current) setStudentsLoading(false);
    }
  };
  const loadAccounts = async () => {
    if (!token || !isAdmin) {
      setAccountsLoading(false);
      return;
    }
    setAccountsLoading(true);
    try {
      setAccounts(await api<any[]>("/admin/accounts/bcs", token));
    } catch (e) {
      fail(e);
    } finally {
      setAccountsLoading(false);
    }
  };
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 280);
    return () => clearTimeout(timer);
  }, [query]);
  const fail = (e: unknown) => {
    const message = e instanceof Error ? e.message : "Có lỗi xảy ra.";
    setError(message);
    setNotifications((n) => [message, ...n].slice(0, 8));
    setNotice("");
  };
  const flash = (message: string) => {
    setNotifications((n) => [message, ...n].slice(0, 8));
    setNotice(message);
    setError("");
    window.setTimeout(() => setNotice(""), 4000);
  };
  const setAuth = (next: Session | null) => {
    setError("");
    setSession(next);
    if (!next) {
      setNotifications([]);
      setModal(null);
      setMenuOpen(false);
      setNotice("");
      setClasses([]);
      setRoster(null);
      setAccounts([]);
      setSelected("");
      setQuery("");
      setSearch("");
    }
    setClassesLoading(Boolean(next));
    setAccountsLoading(next?.user.role === "ADMIN");
    if (next) localStorage.setItem("foxlabs-session", JSON.stringify(next));
    else localStorage.removeItem("foxlabs-session");
  };
  const needsClasses = isOverview || isRoster || isFundPage;
  useEffect(() => {
    if (token && needsClasses) void loadClasses();
    return () => {
      classRequest.current++;
    };
  }, [token, needsClasses]);
  useEffect(() => {
    void loadStudents();
    return () => {
      studentRequest.current++;
    };
  }, [selected, search, token, pathname]);
  useEffect(() => {
    if (isAdminPage) void loadAccounts();
  }, [token, isAdmin, isAdminPage]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("foxlabs-theme", theme);
  }, [theme]);

  if (pathname === "/terms" || pathname === "/privacy")
    return (
      <LegalPage
        page={pathname === "/terms" ? "terms" : "privacy"}
        isSignedIn={Boolean(session)}
      />
    );

  async function download(path: string, name: string) {
    try {
      const blob = await api<Blob>(path, token);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      fail(e);
    }
  }
  async function upload(file?: File) {
    if (!file || !current) return;
    const body = new FormData();
    body.append("file", file);
    setBusy(true);
    try {
      const result = await api<{
        imported: number;
        skipped: number;
        errors: { row: number; reason: string }[];
      }>(`/classes/${current._id}/students/import`, token, {
        method: "POST",
        body,
      });
      await Promise.all([loadStudents(), loadClasses()]);
      flash(
        `Đã nhập ${result.imported} sinh viên; bỏ qua ${result.skipped} dòng.${result.errors.length ? ` Dòng lỗi: ${result.errors.map((e) => `${e.row} (${e.reason})`).join("; ")}` : ""}`,
      );
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  async function deleteClass(item: Classroom) {
    if (
      !window.confirm(`Xóa lớp “${item.name}” và toàn bộ danh sách sinh viên?`)
    )
      return;
    try {
      await api(`/classes/${item._id}`, token, { method: "DELETE" });
      await loadClasses("");
      flash("Đã xóa lớp và danh sách sinh viên.");
    } catch (e) {
      fail(e);
    }
  }
  async function deleteAccount(user: User) {
    if (
      !window.confirm(
        `Xóa tài khoản ${user.username}? Tài khoản sẽ bị gỡ khỏi các lớp.`,
      )
    )
      return;
    try {
      await api(`/admin/accounts/bcs/${user.id}`, token, { method: "DELETE" });
      await loadAccounts();
      flash("Đã xóa tài khoản BCS.");
    } catch (e) {
      fail(e);
    }
  }
  async function removeClassMember(member: Classroom["memberIds"][number]) {
    if (
      !current ||
      !window.confirm(`Gỡ ${member.username} khỏi lớp “${current.name}”?`)
    )
      return;
    try {
      await api(`/classes/${current._id}/members/${member._id}`, token, {
        method: "DELETE",
      });
      await loadClasses(current._id);
      flash(`Đã gỡ ${member.username} khỏi lớp.`);
    } catch (e) {
      fail(e);
    }
  }

  if (pathname === "/forgot-password" || pathname === "/verify-email") {
    return <AccountSecurity key={pathname} recovery={pathname === "/forgot-password"} onComplete={async (reauthenticate, message) => {
      if (reauthenticate || !session) {
        setAuth(null);
        navigate("/login", { replace:true, state:{ accountNotice:message } });
      } else {
        const user=await api<User>("/auth/me",session.accessToken);
        setAuth({...session,user});
        flash(message);
        navigate("/account",{replace:true});
      }
    }}/>;
  }
  if (!session) {
    if (pathname === "/login" || pathname === "/register")
      return (
        <AuthScreen
          register={pathname === "/register"}
          notice={(location.state as {accountNotice?:string}|null)?.accountNotice}
          error={error}
          onClearError={() => setError("")}
          onSuccess={(next) => {
            setAuth(next);
            const from = (location.state as any)?.from as string | undefined;
            if (pathname === "/register") flash(next.verificationSent ? "Đã gửi thư xác minh. Mở Tài khoản để nhập mã." : "Mở Tài khoản để gửi thư xác minh.");
            navigate(from || "/", { replace: true });
          }}
          onError={fail}
        />
      );
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${pathname}${location.search}` }}
      />
    );
  }
  if (pathname === "/login" || pathname === "/register")
    return <Navigate to="/" replace />;
  if (isAdminPage && !isAdmin) return <Navigate to="/" replace />;
  if (!["/", "/sinh-vien", "/quylop", "/admin", "/account"].includes(pathname))
    return <Navigate to="/" replace />;
  const page = isOverview
    ? "Tổng quan"
    : isRoster
      ? "Sinh viên"
      : isFundPage
        ? "Quỹ lớp"
        : isAdminPage
          ? "Tài khoản BCS"
          : "Cài đặt tài khoản";
  const openRoster = (id?: string) => {
    if (id) setSelected(id);
    navigate("/sinh-vien");
  };
  const displayName = session.user.fullName || session.user.username;
  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          className="nav-shade"
          aria-label="Đóng điều hướng"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside
        className={"sidebar" + (menuOpen ? " nav-open" : "")}
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setMenuOpen(false);
        }}
      >
        <Link className="brand" to="/" aria-label="FoxClass — trang chủ">
          <img
            className="brand-mark"
            src={foxLogo}
            alt=""
            width="40"
            height="40"
          />
          <span>
            <b>FoxClass</b>
            <small>STUDENT MANAGEMENT</small>
          </span>
        </Link>

        <div className="rail-label">KHÔNG GIAN QUẢN LÝ</div>
        <Link
          className={`side-link ${pathname === "/" ? "active" : ""}`}
          title="Tổng quan"
          to="/"
        >
          <LayoutDashboard size={17} /> Tổng quan
        </Link>
        <Link
          className={"side-link " + (isRoster ? "active" : "")}
          to="/sinh-vien"
        >
          <Users size={17} /> Sinh viên
        </Link>
        <Link
          className={`side-link ${isFundPage ? "active" : ""}`}
          title="Quỹ lớp"
          to="/quylop"
        >
          <HandCoins size={17} /> Quỹ lớp
        </Link>
        {isAdmin && (
          <Link
            className={`side-link ${isAdminPage ? "active" : ""}`}
            to="/admin"
          >
            <Users size={17} /> Tài khoản BCS
          </Link>
        )}
        <div className="sidebar-spacer" />
        <a
          className="support-link"
          aria-label="Trợ giúp trên Discord"
          href="https://discord.gg/gYTGNYcysE"
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink size={16} /> Trợ giúp
        </a>
        <button
          className="logout-button"
          onClick={() => {
            setAuth(null);
            navigate("/login", { replace: true });
          }}
        >
          <LogOut size={16} /> Đăng xuất
        </button>
      </aside>
      <main className="main-content">
        <WorkspaceHeader
          page={page}
          name={displayName}
          role={isAdmin ? "Quản trị viên" : "Ban cán sự"}
          theme={theme}
          onTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          onMenu={() => setMenuOpen(true)}
          notifications={notifications}
        />
        <div className="page-heading" key={page}>
          <div>
            <h1>{page}</h1>
            <p>
              {isOverview
                ? "Tình hình lớp học và các công việc quản lý."
                : isRoster
                  ? "Tra cứu và cập nhật hồ sơ theo từng lớp."
                  : isFundPage
                    ? "Theo dõi thu chi và các đợt đóng góp."
                    : isAdminPage
                      ? "Quản lý tài khoản ban cán sự."
                      : "Quản lý thông tin đăng nhập và hồ sơ cá nhân."}
            </p>
          </div>
          {isOverview && (
            <button
              className="button primary"
              onClick={() => setModal("class")}
            >
              <Plus size={16} /> Tạo lớp học
            </button>
          )}
        </div>
        {(notice || error) && (
          <div role="status" className={`toast ${error ? "danger" : ""}`}>
            {error ? <X size={17} /> : <Check size={17} />}
            <span>{error || notice}</span>
            <button
              onClick={() => {
                setError("");
                setNotice("");
              }}
              aria-label="Đóng"
            >
              <X size={15} />
            </button>
          </div>
        )}
        {needsClasses && classError ? (
          <div className="panel retry-state" role="alert">
            Không tải được danh sách lớp.{" "}
            <button
              className="button outline"
              onClick={() => void loadClasses()}
            >
              Thử lại
            </button>
          </div>
        ) : isOverview ? (
          classesLoading ? (
            <LoadingState label="Đang tải tổng quan…" />
          ) : (
            <Overview
              classes={classes.map((c) => ({
                id: c._id,
                name: c.name,
                count: c.studentCount,
              }))}
              officers={
                new Set(
                  classes.flatMap((c) =>
                    c.memberIds
                      .filter((m) => m?.role === "BCS")
                      .map((m) => m._id),
                  ),
                ).size
              }
              name={displayName}
              onRoster={openRoster}
              onCreate={() => setModal("class")}
              onFunds={() => navigate("/quylop")}
            />
          )
        ) : isFundPage ? (
          <FundsWorkspace
            classes={classes}
            selectedClassId={selected}
            onSelectClass={setSelected}
            token={token!}
            onError={fail}
            onNotice={flash}
          />
        ) : isAdminPage ? (
          <AdminAccounts
            accounts={accounts}
            loading={accountsLoading}
            onDelete={deleteAccount}
          />
        ) : isAccountPage ? (
          <AccountSettings
            session={session}
            token={token!}
            onUpdated={(user) => {
              const next = { ...session, user };
              setAuth(next);
            }}
            onSignOut={(message) => { setAuth(null); navigate("/login",{replace:true,state:{accountNotice:message}}); }}
          />
        ) : (
          <section className="workspace">
            <div className="class-panel panel">
              <div className="section-head">
                <div>
                  <h2>
                    Lớp học{" "}
                    <span className="count-badge">{classes.length}</span>
                  </h2>
                </div>
                <button
                  className="icon-button solid"
                  aria-label="Tạo lớp"
                  title="Tạo lớp học"
                  onClick={() => setModal("class")}
                >
                  <Plus size={18} />
                </button>
              </div>
              {classesLoading ? (
                <LoadingState label="Đang tải danh sách lớp…" />
              ) : classes.length === 0 ? (
                <div className="empty-class">
                  <div className="empty-icon">
                    <BookOpen size={22} />
                  </div>
                  <b>Chưa có lớp học</b>
                  <p>Tạo lớp đầu tiên để bắt đầu quản lý sinh viên.</p>
                  <button
                    className="button primary"
                    onClick={() => setModal("class")}
                  >
                    <Plus size={16} /> Tạo lớp học
                  </button>
                </div>
              ) : (
                <div className="class-list">
                  {classes.map((item) => (
                    <button
                      key={item._id}
                      className={`class-item ${selected === item._id ? "selected" : ""}`}
                      onClick={() => {
                        if (selected !== item._id) {
                          setStudentsLoading(true);
                          setRoster(null);
                          setSelected(item._id);
                        }
                      }}
                    >
                      <span className="class-avatar">
                        {item.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="class-copy">
                        <b>{item.name}</b>
                        <small>
                          {item.studentCount} sinh viên ·{" "}
                          {item.memberIds?.length || 0} BCS
                        </small>
                      </span>
                      <ChevronDown size={15} className="class-chevron" />
                    </button>
                  ))}
                </div>
              )}
              {isAdmin && current && (
                <div className="admin-members">
                  <b>BCS trong lớp</b>
                  {classesLoading ? (
                    <LoadingState label="Đang tải thành viên…" compact />
                  ) : (
                    <>
                      {current.memberIds
                        ?.filter((member) => member?.role === "BCS")
                        .map((member) => (
                          <div className="member-row" key={member._id}>
                            <span className="member-avatar">
                              {member.username.slice(0, 1).toUpperCase()}
                            </span>
                            <span className="member-copy">
                              <strong>{member.username}</strong>
                              <small>{member.email}</small>
                            </span>
                            <AsyncButton
                              className="row-action remove"
                              onAction={() => removeClassMember(member)}
                              loadingText="Đang gỡ…"
                              aria-label={`Gỡ ${member.username} khỏi lớp`}
                              title="Gỡ khỏi lớp"
                            >
                              <X size={15} />
                            </AsyncButton>
                          </div>
                        ))}
                      {!current.memberIds?.some(
                        (member) => member?.role === "BCS",
                      ) && (
                        <small className="members-empty">
                          Chưa có tài khoản BCS trong lớp.
                        </small>
                      )}
                    </>
                  )}
                </div>
              )}
              {isAdmin && (
                <div className="admin-class-actions">
                  {current && (
                    <AsyncButton
                      className="text-danger"
                      onAction={() => deleteClass(current)}
                      loadingText="Đang xóa lớp…"
                    >
                      <Trash2 size={15} /> Xóa lớp đang chọn
                    </AsyncButton>
                  )}
                </div>
              )}
            </div>
            <section className="roster-panel panel">
              {current ? (
                <>
                  <div className="roster-head">
                    <div>
                      <div className="eyebrow">DANH SÁCH SINH VIÊN</div>
                      <h2>{current.name}</h2>
                      <div className="class-meta">
                        <span>
                          <Users size={14} />
                          {current.studentCount} sinh viên
                        </span>
                        <span className="meta-dot" />
                        <span>
                          {current.memberIds?.length || 0} BCS cùng quản lý
                        </span>
                      </div>
                    </div>
                    <div className="roster-actions">
                      <button
                        className="button outline"
                        onClick={() => setModal("invite")}
                      >
                        <Users size={16} />
                        <span>Mời BCS</span>
                      </button>
                      <button
                        className="button primary"
                        onClick={() => {
                          setEditing(null);
                          setModal("student");
                        }}
                      >
                        <Plus size={16} />
                        <span>Thêm sinh viên</span>
                      </button>
                    </div>
                  </div>
                  <div className="toolbar">
                    <div className="search-box" role="search">
                      <Search size={16} aria-hidden="true" />
                      <input
                        aria-label="Tìm theo tên hoặc mã sinh viên"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) =>
                          e.key === "Enter" && setSearch(query.trim())
                        }
                        placeholder="Tìm theo tên hoặc mã sinh viên"
                      />
                      {query && (
                        <button
                          type="button"
                          aria-label="Xóa tìm kiếm"
                          onClick={() => {
                            setQuery("");
                            setSearch("");
                          }}
                        >
                          <X size={15} />
                        </button>
                      )}
                    </div>
                    <div className="toolbar-actions">
                      <details className="field-menu">
                        <summary className="button outline">
                          <SlidersHorizontal size={16} />
                          <span>Cột hiển thị</span>
                        </summary>
                        <div className="field-popover">
                          <b>Chọn thông tin hiển thị</b>
                          {fields.map((field) => (
                            <label key={field.key}>
                              <input
                                type="checkbox"
                                checked={visible.includes(field.key)}
                                onChange={(e) =>
                                  setVisible((v) =>
                                    e.target.checked
                                      ? [...v, field.key]
                                      : v.length > 1
                                        ? v.filter((key) => key !== field.key)
                                        : v,
                                  )
                                }
                              />
                              {field.label}
                            </label>
                          ))}
                        </div>
                      </details>
                      <AsyncButton
                        className="button outline"
                        onAction={() =>
                          download(
                            `/classes/${selected}/students/export?fields=${visible.join(",")}`,
                            "FoxClass-sinh-vien.xlsx",
                          )
                        }
                        loadingText="Đang xuất…"
                      >
                        <ArrowDownToLine size={16} />
                        <span>Xuất Excel</span>
                      </AsyncButton>
                      <label
                        className={`button outline upload-button ${busy ? "disabled" : ""}`}
                      >
                        {busy ? <Spinner /> : <ArrowUpFromLine size={16} />}
                        <span>{busy ? "Đang nhập…" : "Nhập Excel"}</span>
                        <input
                          type="file"
                          accept=".xlsx"
                          disabled={busy}
                          onChange={(e) => {
                            void upload(e.target.files?.[0]);
                            e.currentTarget.value = "";
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <AsyncButton
                    className="template-link"
                    onAction={() =>
                      download(
                        `/classes/${selected}/students/template`,
                        "FoxClass-mau-nhap.xlsx",
                      )
                    }
                    loadingText="Đang tải mẫu…"
                  >
                    <FileSpreadsheet size={15} /> Tải file Excel mẫu
                  </AsyncButton>
                  {studentError ? (
                    <div className="retry-state" role="alert">
                      Không tải được hồ sơ.{" "}
                      <button
                        className="button outline"
                        onClick={() => void loadStudents()}
                      >
                        Thử lại
                      </button>
                    </div>
                  ) : studentsLoading || roster?.classId !== selected ? (
                    <LoadingState label="Đang tải danh sách sinh viên…" />
                  ) : (
                    <StudentTable
                      key={selected}
                      students={students}
                      columns={selectedFields}
                      search={search}
                      onEdit={(item) => {
                        setEditing(item);
                        setModal("student");
                      }}
                      onDelete={setDeleteTarget}
                      onAdd={() => {
                        setEditing(null);
                        setModal("student");
                      }}
                      onNotice={flash}
                    />
                  )}
                </>
              ) : (
                <div className="empty-roster workspace-empty">
                  <div className="empty-icon">
                    <BookOpen size={22} />
                  </div>
                  <b>Chọn một lớp để bắt đầu</b>
                  <p>Danh sách sinh viên và các thao tác sẽ xuất hiện ở đây.</p>
                </div>
              )}
            </section>
          </section>
        )}
        <footer className="footer">
          <span>© 2026 FoxClass · Đơn giản hóa việc quản lý lớp học.</span>
          <nav className="legal-links" aria-label="Chính sách">
            <Link to="/terms">Điều khoản</Link>
            <Link to="/privacy">Bảo mật</Link>
          </nav>
        </footer>
      </main>
      {deleteTarget && (
        <DeleteStudentDialog
          student={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDelete={async (options) => {
            await api(`/classes/${selected}/students/${deleteTarget._id}`, token, {
              method: "DELETE", body: JSON.stringify(options),
            });
            setDeleteTarget(null);
            await Promise.all([loadStudents(), loadClasses()]);
            flash("Đã xóa sinh viên.");
          }}
        />
      )}
      {modal && (
        <Dialog
          title={
            modal === "class"
              ? "Tạo lớp học mới"
              : modal === "invite"
                ? "Mời BCS vào lớp"
                : editing
                  ? "Chỉnh sửa thông tin"
                  : "Thêm sinh viên mới"
          }
          onClose={() => setModal(null)}
        >
          <FormContent
            mode={modal}
            editing={editing}
            classId={selected}
            token={token!}
            onDone={async (message) => {
              setModal(null);
              await loadClasses();
              await loadStudents();
              flash(message);
            }}
            onError={fail}
          />
        </Dialog>
      )}
    </div>
  );
}

function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
      >
        <header>
          <div>
            <div className="eyebrow">FoxClass</div>
            <h2 id="dialog-title">{title}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Đóng">
            <X size={19} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
function DeleteStudentDialog({ student, onClose, onDelete }: {
  student: Student;
  onClose: () => void;
  onDelete: (options: { removeRoundEntries: boolean; removeLinkedTransactions: boolean }) => Promise<void>;
}) {
  const [removeRoundEntries, setRemoveRoundEntries] = useState(false);
  const [removeLinkedTransactions, setRemoveLinkedTransactions] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <Dialog title="Xóa sinh viên" onClose={() => { if (!busy) onClose(); }}>
      <form className="delete-student-form" onSubmit={async event => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        try {
          await onDelete({ removeRoundEntries, removeLinkedTransactions });
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : "Không thể xóa sinh viên.");
          setBusy(false);
        }
      }}>
        <p>Xóa hồ sơ <strong>{student.fullName}</strong> ({student.studentCode})?</p>
        <fieldset disabled={busy}>
          <legend>Dữ liệu quỹ muốn xóa kèm</legend>
          <label><input type="checkbox" checked={removeRoundEntries} onChange={e => setRemoveRoundEntries(e.target.checked)} />
            <span>Gỡ sinh viên khỏi các đợt đóng quỹ<small>Các đợt và sinh viên khác vẫn được giữ.</small></span>
          </label>
          <label><input type="checkbox" checked={removeLinkedTransactions} onChange={e => setRemoveLinkedTransactions(e.target.checked)} />
            <span>Xóa giao dịch đóng quỹ của sinh viên<small>Giao dịch được lưu vào lịch sử xóa. Các lượt đóng được giữ lại sẽ chuyển về Chưa đóng.</small></span>
          </label>
        </fieldset>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="button" autoFocus disabled={busy} onClick={onClose}>Hủy</button>
          <button type="submit" className="button delete-confirm" disabled={busy}>{busy ? "Đang xóa…" : "Xóa sinh viên"}</button>
        </div>
      </form>
    </Dialog>
  );
}

function FormContent({
  mode,
  editing,
  classId,
  token,
  onDone,
  onError,
}: {
  mode: "class" | "student" | "invite";
  editing: Student | null;
  classId: string;
  token: string;
  onDone: (s: string) => void;
  onError: (e: unknown) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setFormError("");
    setLoading(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (mode === "class") {
        await api("/classes", token, {
          method: "POST",
          body: JSON.stringify(data),
        });
        onDone("Đã tạo lớp học.");
      } else if (mode === "invite") {
        await api(`/classes/${classId}/invitations`, token, {
          method: "POST",
          body: JSON.stringify(data),
        });
        onDone("Đã thêm BCS vào lớp.");
      } else {
        const path = `/classes/${classId}/students${editing ? `/${editing._id}` : ""}`;
        const studentData = Object.fromEntries(
          Object.entries(data).map(([key, value]) => [
            key,
            value === "" ? null : value,
          ]),
        );
        await api(path, token, {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify(studentData),
        });
        onDone(
          editing ? "Đã cập nhật thông tin sinh viên." : "Đã thêm sinh viên.",
        );
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Vui lòng thử lại.");
      onError(err);
    } finally {
      setLoading(false);
    }
  }
  if (mode === "class")
    return (
      <form className="dialog-form" onSubmit={submit}>
        <label>
          Tên lớp
          <input
            autoFocus
            name="name"
            required
            maxLength={100}
            placeholder="Ví dụ: 12A1 · Khóa 2026"
          />
        </label>
        {formError && (
          <p role="alert" className="form-error">
            {formError}
          </p>
        )}
        <div className="dialog-actions">
          <button type="submit" className="button primary" disabled={loading}>
            {loading && <Spinner />}
            {loading ? "Đang lưu…" : "Tạo lớp học"}
          </button>
        </div>
      </form>
    );
  if (mode === "invite")
    return (
      <form className="dialog-form" onSubmit={submit}>
        <label>
          Username hoặc email
          <input
            autoFocus
            name="identifier"
            required
            placeholder="Tìm tài khoản BCS đã đăng ký"
          />
        </label>
        <p className="form-hint">
          BCS sẽ được thêm vào lớp ngay và có thể cùng quản lý danh sách.
        </p>
        {formError && (
          <p role="alert" className="form-error">
            {formError}
          </p>
        )}
        <div className="dialog-actions">
          <button type="submit" className="button primary" disabled={loading}>
            {loading && <Spinner />}
            {loading ? "Đang thêm…" : "Mời vào lớp"}
          </button>
        </div>
      </form>
    );
  const values = editing || emptyStudent;
  return (
    <form className="dialog-form student-form" onSubmit={submit}>
      <div className="form-grid">
        <label>
          Mã sinh viên <sup>*</sup>
          <input
            autoFocus
            name="studentCode"
            defaultValue={values.studentCode}
            required
            maxLength={50}
          />
        </label>
        <label>
          Họ tên <sup>*</sup>
          <input
            name="fullName"
            defaultValue={values.fullName}
            required
            maxLength={160}
          />
        </label>
        <label>
          Ngày sinh <sup>*</sup>
          <input
            name="dateOfBirth"
            type="date"
            defaultValue={editing ? editing.dateOfBirth.slice(0, 10) : ""}
            required
          />
        </label>
        <label>
          Giới tính
          <input
            name="gender"
            type="text"
            maxLength={80}
            defaultValue={values.gender}
            placeholder="Nhập giới tính"
          />
        </label>
        <label>
          Số điện thoại
          <input
            name="phone"
            type="tel"
            maxLength={30}
            defaultValue={values.phone}
          />
        </label>
        <label>
          Email
          <input
            name="email"
            type="email"
            maxLength={254}
            defaultValue={values.email}
          />
        </label>
        <label>
          Dân tộc
          <input name="ethnicity" defaultValue={values.ethnicity} />
        </label>
        <label>
          Chức vụ
          <input name="position" defaultValue={values.position} />
        </label>
        <label className="full-field">
          Địa chỉ
          <input name="address" defaultValue={values.address} />
        </label>
      </div>
      <div className="required-hint">
        <sup>*</sup> Thông tin bắt buộc
      </div>
      {formError && (
        <p role="alert" className="form-error">
          {formError}
        </p>
      )}
      <div className="dialog-actions">
        <button type="submit" className="button primary" disabled={loading}>
          {loading && <Spinner />}
          {loading ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Thêm sinh viên"}
        </button>
      </div>
    </form>
  );
}
