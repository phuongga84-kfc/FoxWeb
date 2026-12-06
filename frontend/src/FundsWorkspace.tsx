import { useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ChevronDown,
  HandCoins,
  History,
  LayoutDashboard,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { FundOverview } from "./dashboard/FundOverview";
import { LoadingState } from "./Loading";
import { api } from "./api";
import {
  Classroom,
  Fund,
  FundDashboard,
  FundRound,
  FundTransaction,
  FundTransactionHistory,
  FundTransactionSnapshot,
  Student,
} from "./types";

type Props = {
  classes: Classroom[];
  selectedClassId: string;
  onSelectClass: (id: string) => void;
  token: string;
  onError: (error: unknown) => void;
  onNotice: (message: string) => void;
};
type Tab = "transactions" | "rounds" | "dashboard" | "history";
type RoundStudent = { id: string; name: string; code: string };

export default function FundsWorkspace({
  classes,
  selectedClassId,
  onSelectClass,
  token,
  onError,
  onNotice,
}: Props) {
  const [funds, setFunds] = useState<Fund[]>([]);
  const [fundId, setFundId] = useState("");
  const [transactions, setTransactions] = useState<FundTransaction[]>([]);
  const [rounds, setRounds] = useState<FundRound[]>([]);
  const [dashboard, setDashboard] = useState<FundDashboard | null>(null);
  const [tab, setTab] = useState<Tab>("dashboard");
  const [modal, setModal] = useState<"fund" | "round" | "transaction" | null>(
    null,
  );
  const [editing, setEditing] = useState<FundTransaction | null>(null);
  const [roundToRemoveFrom, setRoundToRemoveFrom] = useState<FundRound | null>(null);
  const [ledgerRefresh, setLedgerRefresh] = useState(0);
  const [activeRoundId, setActiveRoundId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sortBy, setSortBy] = useState("occurredAt");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");
  const [loading, setLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState(false);
  const [fundsLoading, setFundsLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState("");
  const currentClass = classes.find((item) => item._id === selectedClassId);
  const currentFund = funds.find((item) => item._id === fundId);
  const activeRound =
    rounds.find((item) => item._id === activeRoundId) || rounds[0];

  function selectClass(classId: string) {
    if (classId === selectedClassId) return;
    setFunds([]);
    setFundId("");
    setTransactions([]);
    setRounds([]);
    setDashboard(null);
    setActiveRoundId("");
    setRoundToRemoveFrom(null);
    onSelectClass(classId);
  }
  function selectFund(id: string) {
    if (id === fundId) return;
    setFundId(id);
    setTransactions([]);
    setRounds([]);
    setDashboard(null);
    setActiveRoundId("");
    setRoundToRemoveFrom(null);
  }

  useEffect(() => {
    let alive = true;
    if (!selectedClassId) {
      setFunds([]);
      setFundId("");
      return;
    }
    setFundsLoading(true);
    api<Fund[]>(`/classes/${selectedClassId}/funds`, token)
      .then((items) => {
        if (!alive) return;
        setFunds(items);
        setFundId((previous) =>
          items.some((item) => item._id === previous)
            ? previous
            : items[0]?._id || "",
        );
      })
      .catch(onError)
      .finally(() => {
        if (alive) setFundsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [selectedClassId, token]);

  useEffect(() => {
    let alive = true;
    if (!fundId) {
      setTransactions([]);
      setRounds([]);
      setDashboard(null);
      return;
    }
    setLoading(true);
    setDashboardError(false);
    const query = new URLSearchParams();
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    query.set("sortBy", sortBy);
    query.set("direction", direction);
    const suffix = query.toString();
    async function loadTab() {
      if (tab === "transactions") {
        const rows = await api<FundTransaction[]>(
          `/funds/${fundId}/transactions?${suffix}`,
          token,
        );
        if (alive) setTransactions(rows);
      } else if (tab === "rounds") {
        const rows = await api<FundRound[]>(`/funds/${fundId}/rounds`, token);
        if (alive) setRounds(rows);
      } else if (tab === "dashboard") {
        const summary = await api<FundDashboard>(
          `/funds/${fundId}/dashboard`,
          token,
        );
        if (alive) setDashboard(summary);
      }
    }
    loadTab()
      .catch((error) => {
        if (alive) {
          if (tab === "dashboard") setDashboardError(true);
          onError(error);
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [tab, fundId, from, to, sortBy, direction, token, ledgerRefresh]);

  function toggleSort(field: string) {
    if (field === sortBy)
      setDirection((value) => (value === "asc" ? "desc" : "asc"));
    else {
      setSortBy(field);
      setDirection(field === "occurredAt" ? "desc" : "asc");
    }
  }
  async function createFund(data: Record<string, FormDataEntryValue>) {
    if (!selectedClassId) return;
    try {
      const created = await api<Fund>(
        `/classes/${selectedClassId}/funds`,
        token,
        { method: "POST", body: JSON.stringify(data) },
      );
      setFunds((items) =>
        [...items, created].sort((a, b) => a.name.localeCompare(b.name, "vi")),
      );
      setFundId(created._id);
      setModal(null);
      onNotice("Đã tạo quỹ.");
    } catch (error) {
      onError(error);
    }
  }
  async function deleteFund() {
    if (
      !currentFund ||
      !window.confirm(
        `Xóa quỹ “${currentFund.name}” cùng toàn bộ giao dịch và các đợt đóng?`,
      )
    )
      return;
    setPendingAction("delete-fund");
    try {
      await api(`/funds/${currentFund._id}`, token, { method: "DELETE" });
      const remaining = funds.filter((item) => item._id !== currentFund._id);
      setFunds(remaining);
      setFundId(remaining[0]?._id || "");
      onNotice("Đã xóa quỹ và dữ liệu liên quan.");
    } catch (error) {
      onError(error);
    } finally {
      setPendingAction("");
    }
  }
  async function saveTransaction(data: Record<string, FormDataEntryValue>) {
    if (!currentFund) return;
    const occurredAt = String(data.occurredAt);
    const body = {
      ...data,
      amount: Number(data.amount),
      occurredAt:
        editing && occurredAt === localDateTime(new Date(editing.occurredAt))
          ? editing.occurredAt
          : new Date(occurredAt).toISOString(),
      ...(editing ? { revision: editing.revision ?? 0 } : {}),
    };
    try {
      await api(
        `/funds/${currentFund._id}/transactions${editing ? `/${editing._id}` : ""}`,
        token,
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify(body),
        },
      );
    } finally {
      setLedgerRefresh((value) => value + 1);
    }
    setModal(null);
    onNotice(editing ? "Đã lưu giao dịch." : "Đã ghi giao dịch.");
  }
  async function deleteTransaction(row: FundTransaction) {
    if (!currentFund || pendingAction || row.sourcePaymentId) return;
    if (
      !window.confirm(
        `Xóa giao dịch “${row.description}” với số tiền ${formatMoney(row.amount)} ₫?`,
      )
    )
      return;
    setPendingAction(row._id);
    try {
      await api(`/funds/${currentFund._id}/transactions/${row._id}`, token, {
        method: "DELETE",
        body: JSON.stringify({ revision: row.revision ?? 0 }),
      });
      onNotice("Đã xóa giao dịch.");
    } catch (error) {
      onError(error);
    } finally {
      setLedgerRefresh((value) => value + 1);
      setPendingAction("");
    }
  }
  async function saveRound(data: Record<string, FormDataEntryValue>, studentIds: string[]) {
    if (!currentFund) return;
    const round = await api<FundRound>(`/funds/${currentFund._id}/rounds`, token, {
      method: "POST",
      body: JSON.stringify({ ...data, amount: Number(data.amount), studentIds }),
    });
    setRounds((items) => [round, ...items]);
    setActiveRoundId(round._id);
    setModal(null);
    setLedgerRefresh((value) => value + 1);
    onNotice("Đã tạo đợt đóng quỹ.");
  }
  async function removeRoundStudents(roundId: string, paymentIds: string[]) {
    if (!currentFund) return;
    await api(`/funds/${currentFund._id}/rounds/${roundId}/payments/remove`, token, {
      method: "POST",
      body: JSON.stringify({ paymentIds }),
    });
    const removed = new Set(paymentIds);
    setRounds((items) => items.map((round) => {
      if (round._id !== roundId) return round;
      const payments = round.payments.filter((payment) => !removed.has(payment._id));
      return {
        ...round,
        payments,
        paymentCount: payments.length,
        paidCount: payments.filter((payment) => payment.paid).length,
      };
    }));
    setRoundToRemoveFrom(null);
    setLedgerRefresh((value) => value + 1);
    onNotice(`Đã xóa ${paymentIds.length} sinh viên khỏi đợt đóng quỹ.`);
  }
  async function setPaid(paymentId: string, paid: boolean) {
    if (!currentFund || !activeRound || pendingAction) return;
    setPendingAction(paymentId);
    try {
      await api(
        `/funds/${currentFund._id}/rounds/${activeRound._id}/payments/${paymentId}`,
        token,
        { method: "POST", body: JSON.stringify({ paid }) },
      );
      setLedgerRefresh((value) => value + 1);
    } catch (error) {
      onError(error);
    } finally {
      setPendingAction("");
    }
  }
  async function exportWorkbook() {
    if (!currentFund || pendingAction) return;
    setPendingAction("export");
    const query = new URLSearchParams();
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    query.set("sortBy", sortBy);
    query.set("direction", direction);
    try {
      const blob = await api<Blob>(
        `/funds/${currentFund._id}/export?${query}`,
        token,
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `FoxClass-quy-${currentFund.name.replace(/[^a-z0-9_-]+/gi, "-")}.xlsx`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      onError(error);
    } finally {
      setPendingAction("");
    }
  }

  return (
    <section className="fund-workspace">
      <aside className="class-panel panel fund-nav-panel">
        <div className="section-head">
          <div>
            <div className="eyebrow">DANH SÁCH LỚP</div>
            <h2>Lớp học</h2>
          </div>
        </div>
        <div className="class-list">
          {classes.map((item) => (
            <button
              key={item._id}
              className={`class-item ${selectedClassId === item._id ? "selected" : ""}`}
              onClick={() => selectClass(item._id)}
            >
              <span className="class-avatar">
                {item.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="class-copy">
                <b>{item.name}</b>
                <small>{item.studentCount} sinh viên</small>
              </span>
              <ChevronDown size={15} className="class-chevron" />
            </button>
          ))}
        </div>
        <div className="fund-list-head">
          <b>Quỹ của lớp</b>
          <button
            className="icon-button solid"
            aria-label="Tạo quỹ"
            title="Tạo quỹ"
            disabled={!selectedClassId}
            onClick={() => setModal("fund")}
          >
            <Plus size={17} />
          </button>
        </div>
        {fundsLoading ? (
          <div className="loading-state compact">
            <span className="loading-spinner" />
            <span>Đang tải danh sách quỹ…</span>
          </div>
        ) : funds.length ? (
          <div className="fund-list">
            {funds.map((item) => (
              <button
                key={item._id}
                className={`fund-item ${fundId === item._id ? "selected" : ""}`}
                onClick={() => selectFund(item._id)}
              >
                <HandCoins size={16} />
                <span>{item.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="funds-empty">
            {currentClass ? "Lớp này chưa có quỹ." : "Chọn lớp để xem quỹ."}
          </p>
        )}
      </aside>

      <section className="fund-detail panel">
        {currentFund ? (
          <>
            <header className="fund-detail-head">
              <div>
                <div className="eyebrow">
                  {currentClass?.name || "QUỸ LỚP"} · QUỸ
                </div>
                <h2>{currentFund.name}</h2>
              </div>
              <div className="fund-head-actions">
                <button
                  className="button outline"
                  disabled={Boolean(pendingAction)}
                  onClick={() => void exportWorkbook()}
                >
                  {pendingAction === "export" && (
                    <span className="loading-spinner" />
                  )}
                  {pendingAction === "export" ? (
                    "Đang xuất…"
                  ) : (
                    <>
                      <ArrowDownToLine size={15} /> Xuất Excel
                    </>
                  )}
                </button>
                <button
                  className="icon-button danger-icon"
                  aria-label="Xóa quỹ"
                  title="Xóa quỹ"
                  disabled={Boolean(pendingAction)}
                  onClick={() => void deleteFund()}
                >
                  {pendingAction === "delete-fund" ? (
                    <span className="loading-spinner" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                </button>
              </div>
            </header>
            <nav className="fund-tabs">
              <button
                className={tab === "dashboard" ? "active" : ""}
                onClick={() => setTab("dashboard")}
              >
                <LayoutDashboard size={16} />
                Tổng quan
              </button>
              <button
                className={tab === "transactions" ? "active" : ""}
                onClick={() => setTab("transactions")}
              >
                <Receipt size={16} />
                Giao dịch
              </button>
              <button
                className={tab === "rounds" ? "active" : ""}
                onClick={() => setTab("rounds")}
              >
                <Users size={16} />
                Đợt đóng quỹ
              </button>
              <button
                className={tab === "history" ? "active" : ""}
                onClick={() => setTab("history")}
              >
                <History size={16} />
                Lịch sử thay đổi
              </button>
            </nav>
            {tab === "transactions" && (
              <div className="fund-tab-body">
                <div className="fund-toolbar">
                  <div className="date-filters">
                    <label>
                      Từ ngày
                      <input
                        type="date"
                        value={from}
                        onChange={(event) => setFrom(event.target.value)}
                      />
                    </label>
                    <label>
                      Đến ngày
                      <input
                        type="date"
                        value={to}
                        onChange={(event) => setTo(event.target.value)}
                      />
                    </label>
                  </div>
                  <button
                    className="button primary"
                    onClick={() => {
                      setEditing(null);
                      setModal("transaction");
                    }}
                  >
                    <Plus size={15} /> Ghi giao dịch
                  </button>
                </div>
                <div className="table-wrap fund-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>
                          <button
                            className="sort-button"
                            onClick={() => toggleSort("occurredAt")}
                          >
                            Ngày thực hiện{" "}
                            {sortBy === "occurredAt"
                              ? direction === "asc"
                                ? "↑"
                                : "↓"
                              : "↕"}
                          </button>
                        </th>
                        <th>Loại</th>
                        <th>Nội dung</th>
                        <th className="numeric">Số tiền</th>
                        <th>
                          <button
                            className="sort-button"
                            onClick={() => toggleSort("actorName")}
                          >
                            Người thực hiện{" "}
                            {sortBy === "actorName"
                              ? direction === "asc"
                                ? "↑"
                                : "↓"
                              : "↕"}
                          </button>
                        </th>
                        <th>
                          <button
                            className="sort-button"
                            onClick={() => toggleSort("approverName")}
                          >
                            Người duyệt{" "}
                            {sortBy === "approverName"
                              ? direction === "asc"
                                ? "↑"
                                : "↓"
                              : "↕"}
                          </button>
                        </th>
                        <th className="actions-col">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((row) => (
                        <tr key={row._id}>
                          <td>{formatDateTime(row.occurredAt)}</td>
                          <td>
                            <span
                              className={`transaction-type ${row.type === "INCOME" ? "income" : "expense"}`}
                            >
                              {row.type === "INCOME" ? "Thu" : "Chi"}
                            </span>
                          </td>
                          <td>{row.description}</td>
                          <td
                            className={`numeric ${row.type === "INCOME" ? "income-text" : ""}`}
                          >
                            {formatMoney(row.amount)} ₫
                          </td>
                          <td>{row.actorName}</td>
                          <td>{row.approverName}</td>
                          <td className="actions-col">
                            {row.sourcePaymentId ? (
                              <span className="muted">Đợt đóng quỹ</span>
                            ) : (
                              <div className="transaction-actions">
                                <button
                                  className="button outline"
                                  disabled={Boolean(pendingAction) || loading}
                                  onClick={() => {
                                    setEditing(row);
                                    setModal("transaction");
                                  }}
                                >
                                  <Pencil size={14} />
                                  Sửa
                                </button>
                                <button
                                  className="button outline danger-icon"
                                  disabled={Boolean(pendingAction) || loading}
                                  onClick={() => void deleteTransaction(row)}
                                >
                                  {pendingAction === row._id ? (
                                    <span className="loading-spinner" />
                                  ) : (
                                    <Trash2 size={14} />
                                  )}
                                  Xóa
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!transactions.length && (
                    <div className="fund-empty">
                      {loading ? (
                        <>
                          <span className="loading-spinner" /> Đang tải giao
                          dịch…
                        </>
                      ) : (
                        "Chưa có giao dịch trong khoảng ngày này."
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
            {tab === "rounds" && (
              <div className="fund-tab-body">
                <div className="fund-section-toolbar">
                  <div>
                    <b>Các đợt đóng quỹ</b>
                    <small>{rounds.length} đợt</small>
                  </div>
                  <div className="round-toolbar-actions">
                    <button
                      className="button outline"
                      disabled={!activeRound?.payments.length || loading || Boolean(pendingAction)}
                      onClick={() => setRoundToRemoveFrom(activeRound)}
                    >
                      <Trash2 size={15} /> Xóa sinh viên khỏi đợt
                    </button>
                    <button
                      className="button primary"
                      onClick={() => setModal("round")}
                    >
                      <Plus size={15} /> Tạo đợt
                    </button>
                  </div>
                </div>
                {rounds.length ? (
                  <>
                    <div className="round-picker">
                      {rounds.map((round) => (
                        <button
                          key={round._id}
                          className={`round-chip ${activeRound?._id === round._id ? "selected" : ""}`}
                          onClick={() => setActiveRoundId(round._id)}
                        >
                          <b>{round.name}</b>
                          <small>
                            {round.paidCount}/{round.paymentCount} đã đóng ·{" "}
                            {formatMoney(round.amount)} ₫/người
                          </small>
                        </button>
                      ))}
                    </div>
                    {activeRound && (
                      <>
                        <div className="round-summary">
                          <div>
                            <span>Mức đóng</span>
                            <b>{formatMoney(activeRound.amount)} ₫</b>
                          </div>
                          <div>
                            <span>Đã đóng</span>
                            <b>
                              {activeRound.paidCount} /{" "}
                              {activeRound.paymentCount}
                            </b>
                          </div>
                          <div>
                            <span>Tiến độ</span>
                            <b>
                              {activeRound.paymentCount
                                ? Math.round(
                                    (activeRound.paidCount /
                                      activeRound.paymentCount) *
                                      100,
                                  )
                                : 0}
                              %
                            </b>
                          </div>
                        </div>
                        <div className="table-wrap fund-table-wrap">
                          <table>
                            <thead>
                              <tr>
                                <th>Mã sinh viên</th>
                                <th>Họ tên</th>
                                <th>Trạng thái</th>
                                <th>Ngày đóng</th>
                                <th className="actions-col">Cập nhật</th>
                              </tr>
                            </thead>
                            <tbody>
                              {activeRound.payments.map((payment) => (
                                <tr key={payment._id}>
                                  <td>{payment.studentCode}</td>
                                  <td>{payment.studentName}</td>
                                  <td>
                                    <span
                                      className={`payment-status ${payment.paid ? "paid" : "unpaid"}`}
                                    >
                                      {payment.paid ? "Đã đóng" : "Chưa đóng"}
                                    </span>
                                  </td>
                                  <td>
                                    {payment.paidAt
                                      ? formatDateTime(payment.paidAt)
                                      : "—"}
                                  </td>
                                  <td className="actions-col">
                                    <button
                                      className={`button payment-action ${payment.paid ? "outline payment-action-reopen" : "primary"}`}
                                      disabled={Boolean(pendingAction)}
                                      onClick={() =>
                                        void setPaid(payment._id, !payment.paid)
                                      }
                                    >
                                      {pendingAction === payment._id && (
                                        <span className="loading-spinner" />
                                      )}
                                      {pendingAction === payment._id
                                        ? "Đang cập nhật…"
                                        : payment.paid
                                          ? "Đánh dấu chưa đóng"
                                          : "Đánh dấu đã đóng"}
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {!activeRound.payments.length && (
                            <div className="fund-empty">
                              Đợt này chưa có sinh viên.
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="fund-empty large">
                    <div className="empty-icon">
                      <Users size={21} />
                    </div>
                    <b>Chưa có đợt đóng quỹ</b>
                    <p>
                      Tạo đợt đầu tiên để theo dõi số tiền từng sinh viên cần
                      đóng.
                    </p>
                  </div>
                )}
              </div>
            )}
            {tab === "history" && (
              <TransactionHistory
                key={currentFund._id}
                fundId={currentFund._id}
                token={token}
                refreshKey={ledgerRefresh}
              />
            )}
            {tab === "dashboard" && (
              <div className="fund-tab-body">
                {dashboardError ? (
                  <div className="retry-state" role="alert">
                    Không tải được tổng quan quỹ.
                    <button
                      className="button outline"
                      onClick={() => setLedgerRefresh((n) => n + 1)}
                    >
                      Thử lại
                    </button>
                  </div>
                ) : loading || !dashboard ? (
                  <LoadingState label="Đang tải tổng quan quỹ…" />
                ) : (
                  <FundOverview
                    summary={dashboard}
                    onTransactions={() => setTab("transactions")}
                    onRounds={() => setTab("rounds")}
                  />
                )}
              </div>
            )}
          </>
        ) : (
          <div className="fund-empty large">
            <div className="empty-icon">
              <HandCoins size={23} />
            </div>
            <b>
              {currentClass ? "Chọn hoặc tạo quỹ" : "Chọn một lớp để xem quỹ"}
            </b>
            <p>
              {currentClass
                ? "Tạo nhiều quỹ để theo dõi các khoản riêng biệt của lớp."
                : "Danh sách quỹ của lớp sẽ xuất hiện ở đây."}
            </p>
            {currentClass && !funds.length && (
              <button
                className="button primary"
                onClick={() => setModal("fund")}
              >
                <Plus size={15} /> Tạo quỹ đầu tiên
              </button>
            )}
          </div>
        )}
      </section>
      {modal && (
        <FundDialog
          key={`${modal}:${selectedClassId}`}
          kind={modal}
          rosterClassId={modal === "round" ? currentFund?.classId : undefined}
          token={token}
          transaction={modal === "transaction" ? editing : null}
          onClose={() => setModal(null)}
          onSubmit={
            modal === "fund"
              ? createFund
              : modal === "round"
                ? saveRound
                : saveTransaction
          }
        />
      )}
      {roundToRemoveFrom && currentFund && (
        <RemoveRoundStudentsDialog
          round={roundToRemoveFrom}
          onClose={() => setRoundToRemoveFrom(null)}
          onConfirm={(paymentIds) => removeRoundStudents(roundToRemoveFrom._id, paymentIds)}
        />
      )}
    </section>
  );
}

function FundDialog({
  kind,
  rosterClassId,
  token,
  transaction,
  onClose,
  onSubmit,
}: {
  kind: "fund" | "round" | "transaction";
  rosterClassId?: string;
  token: string;
  transaction: FundTransaction | null;
  onClose: () => void;
  onSubmit: (data: Record<string, FormDataEntryValue>, studentIds: string[]) => Promise<void>;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [roster, setRoster] = useState<RoundStudent[] | null>(null);
  const [rosterError, setRosterError] = useState(false);
  const [rosterRequest, setRosterRequest] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => {
    if (!rosterClassId) return;
    let alive = true;
    api<Student[]>(`/classes/${rosterClassId}/students`, token)
      .then((students) => {
        if (alive) setRoster(students.map((student) => ({
          id: student._id,
          name: student.fullName,
          code: student.studentCode,
        })));
      })
      .catch(() => {
        if (alive) setRosterError(true);
      });
    return () => { alive = false; };
  }, [rosterClassId, token, rosterRequest]);
  const titles = {
    fund: "Tạo quỹ mới",
    round: "Tạo đợt đóng quỹ",
    transaction: transaction ? "Sửa giao dịch" : "Ghi giao dịch",
  };
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || (kind === "round" && !selected.length)) return;
    setLoading(true);
    setError("");
    try {
      await onSubmit(Object.fromEntries(new FormData(event.currentTarget)), selected);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : kind === "round" ? "Không tạo được đợt đóng quỹ." : "Không lưu được giao dịch.",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) =>
        !loading && event.target === event.currentTarget && onClose()
      }
    >
      <section className="dialog" role="dialog" aria-modal="true">
        <header>
          <div>
            <div className="eyebrow">FoxClass · QUỸ LỚP</div>
            <h2>{titles[kind]}</h2>
          </div>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Đóng"
            disabled={loading}
          >
            <X size={18} />
          </button>
        </header>
        <form className="dialog-form" onSubmit={submit}>
          {kind === "fund" && (
            <label>
              Tên quỹ
              <input
                autoFocus
                name="name"
                required
                maxLength={100}
                placeholder="Ví dụ: Quỹ lớp, Quỹ hoạt động"
              />
            </label>
          )}
          {kind === "round" && (
            <>
              <label>
                Tên đợt đóng
                <input
                  autoFocus
                  name="name"
                  required
                  maxLength={120}
                  placeholder="Ví dụ: Đợt đóng quỹ học kỳ I"
                />
              </label>
              <label className="spaced-label">
                Số tiền mỗi sinh viên
                <input
                  name="amount"
                  type="number"
                  min="1"
                  step="1"
                  required
                  placeholder="50000"
                />
              </label>
              <fieldset className="round-student-fieldset">
                <legend>Chọn sinh viên cần thêm vào đợt</legend>
                {rosterError ? (
                  <div className="retry-state" role="alert">
                    Không tải được danh sách sinh viên.
                    <button className="button outline" type="button" onClick={() => {
                      setRosterError(false);
                      setRosterRequest((value) => value + 1);
                    }}>Thử lại</button>
                  </div>
                ) : !roster ? (
                  <LoadingState label="Đang tải danh sách sinh viên…" />
                ) : roster.length ? (
                  <RoundStudentPicker students={roster} selected={selected} onSelect={setSelected} disabled={loading} />
                ) : (
                  <p>Lớp này chưa có sinh viên.</p>
                )}
              </fieldset>
            </>
          )}
          {kind === "transaction" && (
            <>
              <label>
                Loại giao dịch
                <select
                  autoFocus
                  name="type"
                  defaultValue={transaction?.type ?? "INCOME"}
                >
                  <option value="INCOME">Thu</option>
                  <option value="EXPENSE">Chi</option>
                </select>
              </label>
              <label className="spaced-label">
                Số tiền
                <input
                  name="amount"
                  type="number"
                  min="1"
                  step="1"
                  required
                  placeholder="50000"
                  defaultValue={transaction?.amount}
                />
              </label>
              <label className="spaced-label">
                Nội dung
                <input
                  name="description"
                  required
                  maxLength={250}
                  placeholder="Mô tả khoản thu hoặc chi"
                  defaultValue={transaction?.description}
                />
              </label>
              <label className="spaced-label">
                Ngày và giờ thực hiện
                <input
                  name="occurredAt"
                  type="datetime-local"
                  required
                  defaultValue={localDateTime(
                    transaction ? new Date(transaction.occurredAt) : new Date(),
                  )}
                />
              </label>
              {!transaction && (
                <p className="form-hint">
                  Ngày và giờ được điền sẵn theo thời điểm hiện tại. Người ghi
                  nhận cũng được lưu là người duyệt giao dịch.
                </p>
              )}
            </>
          )}
          {error && (
            <p className="transaction-form-error" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            <button className="button primary" type="submit" disabled={loading || (kind === "round" && !selected.length)}>
              {loading && <span className="loading-spinner" />}
              {loading
                ? kind === "fund"
                  ? "Đang tạo quỹ…"
                  : kind === "round"
                    ? "Đang tạo đợt…"
                    : "Đang lưu…"
                : kind === "fund"
                  ? "Tạo quỹ"
                  : kind === "round"
                    ? "Tạo đợt"
                    : "Lưu giao dịch"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

const historyLabels = {
  EDIT: "Sửa giao dịch",
  DELETE: "Xóa giao dịch",
  PAYMENT_REOPEN: "Chuyển về chưa đóng",
};

function RoundStudentPicker({
  students,
  selected,
  onSelect,
  disabled = false,
  allowSelectAll = true,
}: {
  students: RoundStudent[];
  selected: string[];
  onSelect: (ids: string[]) => void;
  disabled?: boolean;
  allowSelectAll?: boolean;
}) {
  const checked = new Set(selected);
  const allSelected = selected.length === students.length;
  return (
    <>
      <div className="round-student-picker-head">
        <span aria-live="polite">Đã chọn {selected.length}/{students.length} sinh viên</span>
        {allowSelectAll && (
          <button
            className="button outline"
            type="button"
            disabled={disabled}
            onClick={() => onSelect(allSelected ? [] : students.map((student) => student.id))}
          >
            {allSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}
          </button>
        )}
      </div>
      <ul className="round-student-list">
        {students.map((student) => (
          <li key={student.id}>
            <label>
              <input
                type="checkbox"
                checked={checked.has(student.id)}
                disabled={disabled}
                onChange={(event) => onSelect(event.target.checked
                  ? [...selected, student.id]
                  : selected.filter((id) => id !== student.id))}
              />
              <span>{student.name}</span>
              <small>{student.code}</small>
            </label>
          </li>
        ))}
      </ul>
    </>
  );
}

function RemoveRoundStudentsDialog({
  round,
  onClose,
  onConfirm,
}: {
  round: FundRound;
  onClose: () => void;
  onConfirm: (ids: string[]) => Promise<void>;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const checked = new Set(selected);
  const selectedPayments = round.payments.filter((payment) => checked.has(payment._id));

  useEffect(() => {
    title.current?.focus();
  }, [confirming]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || !selectedPayments.length) return;
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setLoading(true);
    setError("");
    try {
      await onConfirm(selectedPayments.map((payment) => payment._id));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Không xóa được sinh viên khỏi đợt.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => !loading && event.target === event.currentTarget && onClose()}
    >
      <section
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="remove-round-students-title"
        onKeyDown={(event) => {
          if (event.key === "Escape" && !loading) onClose();
        }}
      >
        <header>
          <h2 id="remove-round-students-title" ref={title} tabIndex={-1}>
            {confirming ? "Xác nhận xóa sinh viên khỏi đợt" : "Xóa sinh viên khỏi đợt"}
          </h2>
          <button className="icon-button" onClick={onClose} aria-label="Đóng" disabled={loading}>
            <X size={18} />
          </button>
        </header>
        <form className="dialog-form" onSubmit={submit}>
          <p className="round-removal-name">Đợt đóng quỹ <strong>{round.name}</strong></p>
          {confirming ? (
            <>
              <p>Xóa {selectedPayments.length} sinh viên sau khỏi đợt?</p>
              <ul className="round-student-list">
                {selectedPayments.map((payment) => (
                  <li key={payment._id} className="round-student-review">
                    <span>{payment.studentName}</span>
                    <small>{payment.studentCode}</small>
                  </li>
                ))}
              </ul>
              {selectedPayments.some((payment) => payment.paid) && (
                <p className="round-removal-note">Các khoản đã thu vẫn được giữ trong sổ quỹ.</p>
              )}
            </>
          ) : (
            <fieldset className="round-student-fieldset">
              <legend>Chọn sinh viên cần xóa</legend>
              <RoundStudentPicker
                students={round.payments.map((payment) => ({
                  id: payment._id,
                  name: payment.studentName,
                  code: payment.studentCode,
                }))}
                selected={selected}
                onSelect={setSelected}
                allowSelectAll={false}
              />
            </fieldset>
          )}
          {error && <p className="transaction-form-error" role="alert">{error}</p>}
          <div className="dialog-actions round-removal-actions">
            <button
              className="button outline"
              type="button"
              disabled={loading}
              onClick={confirming ? () => {
                setConfirming(false);
                setError("");
              } : onClose}
            >
              {confirming ? "Quay lại" : "Hủy"}
            </button>
            <button
              className={`button ${confirming ? "round-remove-confirm" : "primary"}`}
              type="submit"
              disabled={loading || !selected.length}
            >
              {loading && <span className="loading-spinner" />}
              {confirming ? loading ? "Đang xóa…" : "Xác nhận xóa" : "Tiếp tục"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function TransactionHistory({
  fundId,
  token,
  refreshKey,
}: {
  fundId: string;
  token: string;
  refreshKey: number;
}) {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<FundTransactionHistory | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    setError("");
    setResult(null);
    api<FundTransactionHistory>(
      `/funds/${fundId}/transactions/history?page=${page}`,
      token,
    )
      .then((value) => {
        if (alive) setResult(value);
      })
      .catch((failure) => {
        if (alive)
          setError(
            failure instanceof Error
              ? failure.message
              : "Không tải được lịch sử.",
          );
      });
    return () => {
      alive = false;
    };
  }, [fundId, token, page, refreshKey]);

  return (
    <section className="fund-tab-body" aria-label="Lịch sử thay đổi">
      {error ? (
        <p className="transaction-form-error" role="alert">
          {error}
        </p>
      ) : !result ? (
        <div className="fund-empty" role="status">
          <span className="loading-spinner" /> Đang tải lịch sử…
        </div>
      ) : result.items.length ? (
        <div className="transaction-history">
          {result.items.map((item) => (
            <article className="transaction-history-item" key={item._id}>
              <header>
                <b>{historyLabels[item.action]}</b>
                <span>
                  {item.changedByName} · {formatDateTime(item.changedAt)}
                </span>
              </header>
              <div className="transaction-history-values">
                <HistorySnapshot label="Trước thay đổi" value={item.before} />
                {item.after && (
                  <HistorySnapshot label="Sau thay đổi" value={item.after} />
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="fund-empty">Chưa có thay đổi nào trong quỹ này.</div>
      )}
      {(page > 1 || result?.hasMore) && (
        <nav className="transaction-history-pages" aria-label="Trang lịch sử">
          <button
            type="button"
            className="button outline"
            disabled={page === 1}
            onClick={() => setPage((value) => value - 1)}
          >
            Trang trước
          </button>
          <span>Trang {page}</span>
          <button
            type="button"
            className="button outline"
            disabled={!result?.hasMore}
            onClick={() => setPage((value) => value + 1)}
          >
            Trang sau
          </button>
        </nav>
      )}
    </section>
  );
}

function HistorySnapshot({
  label,
  value,
}: {
  label: string;
  value: FundTransactionSnapshot;
}) {
  return (
    <div>
      <b>{label}</b>
      <span>
        {value.type === "INCOME" ? "Thu" : "Chi"} · {formatMoney(value.amount)}{" "}
        ₫ · {formatDateTime(value.occurredAt)}
      </span>
      <span>{value.description}</span>
    </div>
  );
}

function localDateTime(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
function formatMoney(value: number) {
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 }).format(
    value || 0,
  );
}
function formatDateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(date);
}
