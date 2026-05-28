const storageKey = "test-ui-theme";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

const formatNumber = (n) => new Intl.NumberFormat("zh-CN").format(n);

const nowLabel = () => {
  const d = new Date();
  const pad = (x) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const setTheme = (theme) => {
  if (theme === "light") document.documentElement.setAttribute("data-theme", "light");
  else document.documentElement.removeAttribute("data-theme");
  localStorage.setItem(storageKey, theme);
  $("#themeLabel").textContent = theme === "light" ? "浅色" : "深色";
};

const getTheme = () => {
  const saved = localStorage.getItem(storageKey);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia?.("(prefers-color-scheme: light)")?.matches ? "light" : "dark";
};

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const pick = (arr) => arr[rand(0, arr.length - 1)];

const makeMetric = () => {
  const requests = rand(1200, 19500);
  const requestsDelta = rand(-12, 26);
  const success = rand(930, 999) / 10;
  const successDelta = rand(-6, 8) / 10;
  const latency = rand(58, 540);
  const latencyDelta = rand(-18, 20);
  return { requests, requestsDelta, success, successDelta, latency, latencyDelta };
};

const renderMetric = (m) => {
  $("#mRequests").textContent = formatNumber(m.requests);
  $("#mRequestsDelta").textContent = `${m.requestsDelta >= 0 ? "▲" : "▼"} ${Math.abs(m.requestsDelta)}%`;
  $("#mRequestsDelta").classList.toggle("is-up", m.requestsDelta >= 0);
  $("#mRequestsDelta").classList.toggle("is-down", m.requestsDelta < 0);

  $("#mSuccess").textContent = `${m.success.toFixed(1)}%`;
  $("#mSuccessDelta").textContent = `${m.successDelta >= 0 ? "▲" : "▼"} ${Math.abs(m.successDelta).toFixed(1)}%`;
  $("#mSuccessDelta").classList.toggle("is-up", m.successDelta >= 0.2);
  $("#mSuccessDelta").classList.toggle("is-down", m.successDelta <= -0.2);
  $("#mSuccessDelta").classList.toggle("is-flat", m.successDelta > -0.2 && m.successDelta < 0.2);
  $("#pSuccess").style.width = `${clamp(m.success, 0, 100)}%`;

  $("#mLatency").textContent = `${m.latency} ms`;
  $("#mLatencyDelta").textContent = `${m.latencyDelta >= 0 ? "▲" : "▼"} ${Math.abs(m.latencyDelta)}%`;
  $("#mLatencyDelta").classList.toggle("is-up", m.latencyDelta < 0);
  $("#mLatencyDelta").classList.toggle("is-down", m.latencyDelta >= 0);
};

const toast = ({ title, message, variant = "info" }) => {
  const el = document.createElement("div");
  el.className = "toast";
  const iconMap = { info: "i", success: "✓", warning: "!", danger: "×" };
  el.innerHTML = `
    <div class="toast__icon" aria-hidden="true">${iconMap[variant] ?? "i"}</div>
    <div>
      <div class="toast__title">${title}</div>
      <div class="toast__msg">${message}</div>
    </div>
    <button class="toast__close" type="button" aria-label="关闭">✕</button>
  `;
  const stack = $("#toasts");
  stack.appendChild(el);
  const close = () => {
    el.style.opacity = "0";
    el.style.transform = "translateY(8px)";
    window.setTimeout(() => el.remove(), 160);
  };
  $(".toast__close", el).addEventListener("click", close);
  window.setTimeout(close, 4200);
};

const openModal = () => {
  $("#overlay").hidden = false;
  $("#modal").hidden = false;
  $("#btnModalClose").focus();
};

const closeModal = () => {
  $("#overlay").hidden = true;
  $("#modal").hidden = true;
};

const drawChart = (values) => {
  const canvas = $("#chart");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const pad = 18;
  const chartW = w - pad * 2;
  const chartH = h - pad * 2;
  const maxV = Math.max(...values, 1);
  const barW = chartW / values.length;

  const css = getComputedStyle(document.documentElement);
  const brand = css.getPropertyValue("--brand").trim();
  const brand2 = css.getPropertyValue("--brand2").trim();
  const border = css.getPropertyValue("--border").trim();

  ctx.save();
  ctx.translate(pad, pad);
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const y = (chartH / 4) * i;
    ctx.moveTo(0, y);
    ctx.lineTo(chartW, y);
  }
  ctx.stroke();

  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    const bh = (v / maxV) * (chartH - 12);
    const x = i * barW + barW * 0.16;
    const y = chartH - bh;
    const bw = barW * 0.68;

    const grad = ctx.createLinearGradient(0, y, 0, chartH);
    grad.addColorStop(0, brand);
    grad.addColorStop(1, brand2);
    ctx.fillStyle = grad;
    ctx.strokeStyle = "rgba(255,255,255,.10)";
    roundRect(ctx, x, y, bw, bh, 10);
    ctx.fill();
  }
  ctx.restore();
};

const roundRect = (ctx, x, y, w, h, r) => {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
};

const statuses = [
  { key: "success", label: "成功", cls: "status--success" },
  { key: "warning", label: "警告", cls: "status--warning" },
  { key: "error", label: "错误", cls: "status--error" },
];

const makeRows = (count = 42) => {
  const names = ["订单同步", "消息推送", "鉴权服务", "计费接口", "搜索索引", "库存更新", "回调处理", "风控校验"];
  return Array.from({ length: count }).map((_, idx) => {
    const st = pick(statuses);
    return {
      id: `T-${String(idx + 1).padStart(4, "0")}`,
      name: `${pick(names)} #${rand(10, 99)}`,
      status: st.key,
      statusLabel: st.label,
      statusCls: st.cls,
      latency: rand(38, 980),
      updatedAt: nowLabel(),
    };
  });
};

let allRows = [];
let viewRows = [];
let page = 1;
const pageSize = 10;
let filter = "all";
let query = "";

const applyTable = () => {
  const q = query.trim().toLowerCase();
  let rows = allRows;
  if (filter !== "all") rows = rows.filter((r) => r.status === filter);
  if (q) rows = rows.filter((r) => r.id.toLowerCase().includes(q) || r.name.toLowerCase().includes(q));
  viewRows = rows;

  const total = viewRows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  page = clamp(page, 1, totalPages);

  const start = (page - 1) * pageSize;
  const slice = viewRows.slice(start, start + pageSize);
  renderTable(slice, { total, totalPages });
};

const renderTable = (rows, { total, totalPages }) => {
  const tbody = $("#tableBody");
  tbody.innerHTML = rows
    .map((r) => {
      return `
        <tr>
          <td>${escapeHtml(r.id)}</td>
          <td>${escapeHtml(r.name)}</td>
          <td>
            <span class="status ${r.statusCls}">
              <span class="dot" aria-hidden="true"></span>
              ${escapeHtml(r.statusLabel)}
            </span>
          </td>
          <td>${r.latency} ms</td>
          <td>${escapeHtml(r.updatedAt)}</td>
          <td class="td-right">
            <button class="btn btn--ghost btn--sm" type="button" data-action="detail" data-id="${escapeAttr(r.id)}">详情</button>
          </td>
        </tr>
      `;
    })
    .join("");

  $("#pagerMeta").textContent = `第 ${page} / ${totalPages} 页 · 共 ${total} 条`;
  $("#btnPrev").disabled = page <= 1;
  $("#btnNext").disabled = page >= totalPages;
};

const escapeHtml = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const escapeAttr = (s) => escapeHtml(s).replaceAll("`", "&#096;");

const toggleSkeleton = () => {
  $(".content").classList.toggle("skeleton");
};

const formatBytes = (bytes) => {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
};

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "true");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
};

const setupTabs = () => {
  const root = $('[data-tabs="layoutTabs"]');
  if (!root) return;
  const buttons = $$(".tabs__btn", root);
  const panels = $$(".tabpanel", root);

  const setActive = (name) => {
    buttons.forEach((b) => {
      const active = (b.dataset.tab ?? "") === name;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    panels.forEach((p) => {
      const active = (p.dataset.panel ?? "") === name;
      p.classList.toggle("is-hidden", !active);
    });
  };

  buttons.forEach((b) => b.addEventListener("click", () => setActive(b.dataset.tab ?? "intro")));
  setActive("intro");
};

const setupAccordion = () => {
  const root = $("#accordion");
  if (!root) return;
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-acc]");
    if (!btn) return;
    const panelId = btn.getAttribute("data-acc");
    const panel = panelId ? $("#" + CSS.escape(panelId)) : null;
    if (!panel) return;
    const expanded = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", expanded ? "false" : "true");
    panel.hidden = expanded;
  });
};

const setupStatsAndLog = () => {
  const sConcurrent = $("#sConcurrent");
  const sHit = $("#sHit");
  const sQueue = $("#sQueue");
  const statsJson = $("#statsJson");
  const btnGenStats = $("#btnGenStats");
  const btnCopyJson = $("#btnCopyJson");
  const btnAddLog = $("#btnAddLog");
  const btnClearLog = $("#btnClearLog");
  const timeline = $("#timeline");
  if (!sConcurrent || !sHit || !sQueue || !statsJson || !btnGenStats || !btnCopyJson || !btnAddLog || !btnClearLog || !timeline) return;

  const makeStats = () => {
    const concurrent = rand(6, 220);
    const hit = rand(72, 99) + rand(0, 9) / 10;
    const queue = rand(0, 320);
    return { concurrent, hitRate: hit, queue, updatedAt: nowLabel() };
  };

  const renderStats = (s) => {
    sConcurrent.textContent = String(s.concurrent);
    sHit.textContent = `${s.hitRate.toFixed(1)}%`;
    sQueue.textContent = String(s.queue);
    statsJson.textContent = JSON.stringify(s, null, 2);
  };

  let logs = [];
  const pushLog = (title, meta) => {
    logs.unshift({ id: crypto.randomUUID?.() ?? String(Date.now()) + String(Math.random()), title, meta, at: nowLabel() });
    logs = logs.slice(0, 8);
    timeline.innerHTML = logs
      .map((l) => {
        return `
          <div class="titem">
            <div class="titem__dot" aria-hidden="true"></div>
            <div class="titem__main">
              <div class="titem__title">${escapeHtml(l.title)}</div>
              <div class="titem__meta">${escapeHtml(l.at)} · ${escapeHtml(l.meta)}</div>
            </div>
          </div>
        `;
      })
      .join("");
  };

  const refresh = () => {
    renderStats(makeStats());
    pushLog("系统启动", "初始化 UI 组件");
    pushLog("读取配置", "使用本地主题偏好");
    pushLog("渲染完成", "布局/表单/表格已准备");
  };

  btnGenStats.addEventListener("click", () => {
    renderStats(makeStats());
    pushLog("刷新统计", "生成随机数据");
    toast({ title: "统计已生成", message: "已更新面板与 JSON", variant: "success" });
  });

  btnCopyJson.addEventListener("click", async () => {
    const ok = await copyText(statsJson.textContent || "");
    toast({ title: ok ? "已复制" : "复制失败", message: ok ? "JSON 已复制到剪贴板" : "浏览器阻止了剪贴板写入", variant: ok ? "success" : "warning" });
  });

  btnAddLog.addEventListener("click", () => {
    pushLog(pick(["请求完成", "缓存命中", "任务重试", "队列更新", "连接恢复"]), pick(["耗时 42ms", "耗时 110ms", "耗时 260ms", "异常已恢复", "触发降级"]));
  });
  btnClearLog.addEventListener("click", () => {
    logs = [];
    timeline.innerHTML = "";
    toast({ title: "已清空", message: "时间线已清空（演示）", variant: "info" });
  });

  $("#btnEmptyAction")?.addEventListener("click", () => toast({ title: "创建", message: "点击了空状态操作（演示）", variant: "info" }));

  refresh();
};

const setupKanban = () => {
  const board = $("#kanbanBoard");
  const btnReset = $("#btnResetKanban");
  if (!board || !btnReset) return;

  const initial = () => [
    { id: "k1", col: "todo", title: "设计评审", meta: "P1 · UI" },
    { id: "k2", col: "todo", title: "对齐间距", meta: "P2 · CSS" },
    { id: "k3", col: "doing", title: "接入接口", meta: "P1 · API" },
    { id: "k4", col: "doing", title: "修复兼容", meta: "P3 · Web" },
    { id: "k5", col: "done", title: "初始化项目", meta: "Done · Git" },
  ];

  let cards = initial();

  const render = () => {
    const lists = {
      todo: $('[data-list="todo"]', board),
      doing: $('[data-list="doing"]', board),
      done: $('[data-list="done"]', board),
    };
    Object.values(lists).forEach((l) => (l.innerHTML = ""));
    cards.forEach((c) => {
      const el = document.createElement("div");
      el.className = "kan-card";
      el.setAttribute("draggable", "true");
      el.dataset.id = c.id;
      el.innerHTML = `
        <div class="kan-card__title">${escapeHtml(c.title)}</div>
        <div class="kan-card__meta">${escapeHtml(c.meta)}</div>
      `;
      lists[c.col]?.appendChild(el);
    });
    ["todo", "doing", "done"].forEach((k) => {
      const count = cards.filter((c) => c.col === k).length;
      board.querySelector(`[data-count="${k}"]`)?.replaceChildren(document.createTextNode(String(count)));
    });
  };

  const setOver = (list, over) => list.classList.toggle("is-over", over);

  board.addEventListener("dragstart", (e) => {
    const el = e.target.closest(".kan-card");
    if (!el) return;
    el.classList.add("is-dragging");
    e.dataTransfer.setData("text/plain", el.dataset.id ?? "");
    e.dataTransfer.effectAllowed = "move";
  });
  board.addEventListener("dragend", (e) => {
    const el = e.target.closest(".kan-card");
    el?.classList.remove("is-dragging");
    $$(".kan-list", board).forEach((l) => setOver(l, false));
  });
  $$(".kan-list", board).forEach((list) => {
    list.addEventListener("dragover", (e) => {
      e.preventDefault();
      setOver(list, true);
      e.dataTransfer.dropEffect = "move";
    });
    list.addEventListener("dragleave", () => setOver(list, false));
    list.addEventListener("drop", (e) => {
      e.preventDefault();
      setOver(list, false);
      const id = e.dataTransfer.getData("text/plain");
      const col = list.dataset.list;
      if (!id || !col) return;
      const c = cards.find((x) => x.id === id);
      if (!c) return;
      c.col = col;
      render();
    });
  });

  btnReset.addEventListener("click", () => {
    cards = initial();
    render();
    toast({ title: "已重置", message: "看板已恢复默认状态", variant: "info" });
  });

  render();
};

const setupUpload = () => {
  const dropzone = $("#dropzone");
  const fileInput = $("#fileInput");
  const grid = $("#fileGrid");
  const btnClear = $("#btnClearFiles");
  if (!dropzone || !fileInput || !grid || !btnClear) return;

  let items = [];

  const addFiles = (files) => {
    const arr = Array.from(files ?? []);
    arr.forEach((f) => {
      const id = crypto.randomUUID?.() ?? String(Date.now()) + String(Math.random());
      const url = f.type.startsWith("image/") ? URL.createObjectURL(f) : "";
      items.push({ id, name: f.name, size: f.size, type: f.type, url });
    });
    render();
  };

  const clear = () => {
    items.forEach((i) => i.url && URL.revokeObjectURL(i.url));
    items = [];
    render();
  };

  const render = () => {
    grid.innerHTML = items
      .map((i) => {
        const thumb = i.url
          ? `<img src="${escapeAttr(i.url)}" alt="${escapeAttr(i.name)}" />`
          : `<div class="muted">${escapeHtml((i.type || "file").split("/")[0])}</div>`;
        return `
          <div class="file" data-id="${escapeAttr(i.id)}">
            <div class="file__thumb">${thumb}</div>
            <div class="file__meta">
              <div style="min-width:0">
                <div class="file__name" title="${escapeAttr(i.name)}">${escapeHtml(i.name)}</div>
                <div class="file__size">${escapeHtml(formatBytes(i.size))}</div>
              </div>
              <div class="file__actions">
                <button class="btn btn--ghost btn--sm" type="button" data-remove="${escapeAttr(i.id)}">移除</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  };

  dropzone.addEventListener("click", () => fileInput.click());
  dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener("change", () => addFiles(fileInput.files));
  btnClear.addEventListener("click", () => {
    clear();
    toast({ title: "已清空", message: "文件预览已清空", variant: "info" });
  });

  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("is-over");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-over"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("is-over");
    addFiles(e.dataTransfer.files);
  });

  grid.addEventListener("click", (e) => {
    const id = e.target.closest("button[data-remove]")?.getAttribute("data-remove");
    if (!id) return;
    const idx = items.findIndex((x) => x.id === id);
    if (idx < 0) return;
    const it = items[idx];
    if (it.url) URL.revokeObjectURL(it.url);
    items.splice(idx, 1);
    render();
  });
};

const init = () => {
  setTheme(getTheme());

  allRows = makeRows(47);
  applyTable();

  renderMetric(makeMetric());
  drawChart(Array.from({ length: 12 }).map(() => rand(20, 100)));

  $("#btnTheme").addEventListener("click", () => {
    setTheme(getTheme() === "light" ? "dark" : "light");
    drawChart(Array.from({ length: 12 }).map(() => rand(20, 100)));
  });

  $("#btnToast").addEventListener("click", () => {
    toast({ title: "提示", message: `这是一条演示通知 · ${nowLabel()}`, variant: pick(["info", "success", "warning", "danger"]) });
  });

  $("#btnSidebar").addEventListener("click", () => {
    const sidebar = $("#sidebar");
    sidebar.classList.toggle("is-collapsed");
    const expanded = !sidebar.classList.contains("is-collapsed");
    $("#btnSidebar").setAttribute("aria-expanded", String(expanded));
  });

  $("#btnModal").addEventListener("click", openModal);
  $("#btnModalClose").addEventListener("click", closeModal);
  $("#btnModalCancel").addEventListener("click", closeModal);
  $("#btnModalOk").addEventListener("click", () => {
    toast({ title: "确认", message: "你点击了确认（演示）", variant: "success" });
    closeModal();
  });
  $("#overlay").addEventListener("click", closeModal);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#modal").hidden) closeModal();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      $("#tableSearch").focus();
      toast({ title: "快捷键", message: "已聚焦到表格搜索框（Ctrl/⌘ + K）", variant: "info" });
    }
  });

  $("#btnModalToast").addEventListener("click", () => {
    toast({ title: "来自弹窗", message: "弹窗内部触发提示", variant: "info" });
  });
  $("#btnModalRandom").addEventListener("click", () => {
    renderMetric(makeMetric());
    toast({ title: "已刷新", message: "指标已重新生成", variant: "success" });
  });

  $("#btnLoading").addEventListener("click", toggleSkeleton);

  $("#demoForm").addEventListener("submit", (e) => {
    e.preventDefault();
    $("#formStatus").textContent = "已提交";
    $("#formStatus").classList.remove("tag--neutral");
    $("#formStatus").classList.add("tag--good");
    toast({ title: "提交成功", message: "表单已在前端拦截提交（演示）", variant: "success" });
  });
  $("#demoForm").addEventListener("reset", () => {
    $("#formStatus").textContent = "未提交";
    $("#formStatus").classList.remove("tag--good");
    $("#formStatus").classList.add("tag--neutral");
  });

  $("#tableSearch").addEventListener("input", (e) => {
    query = e.target.value ?? "";
    page = 1;
    applyTable();
  });

  $("#btnRefresh").addEventListener("click", () => {
    allRows = makeRows(47);
    page = 1;
    applyTable();
    toast({ title: "已刷新", message: "表格数据已重新生成", variant: "info" });
  });

  $$(".seg__btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".seg__btn").forEach((b) => {
        b.classList.toggle("is-active", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      filter = btn.dataset.filter ?? "all";
      page = 1;
      applyTable();
    });
  });

  $("#btnPrev").addEventListener("click", () => {
    page -= 1;
    applyTable();
  });
  $("#btnNext").addEventListener("click", () => {
    page += 1;
    applyTable();
  });

  $("#tableBody").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const id = btn.getAttribute("data-id") ?? "";
    const row = allRows.find((r) => r.id === id);
    if (!row) return;
    openModal();
    $("#modalTitle").textContent = `详情：${row.id}`;
    toast({ title: "查看详情", message: `${row.name} · ${row.statusLabel} · ${row.latency}ms`, variant: "info" });
  });

  $("#globalSearch").addEventListener("input", (e) => {
    const v = String(e.target.value ?? "").trim();
    if (!v) return;
    toast({ title: "搜索", message: `你输入了：${v}（仅演示，不做实际搜索）`, variant: "info" });
  });

  const obs = new ResizeObserver(() => {
    drawChart(Array.from({ length: 12 }).map(() => rand(20, 100)));
  });
  obs.observe($("#chart"));

  setupTabs();
  setupAccordion();
  setupStatsAndLog();
  setupKanban();
  setupUpload();
};

init();
