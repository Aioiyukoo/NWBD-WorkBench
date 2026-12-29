import { useEffect, useMemo, useState } from "react"
import { Button, IconButton } from "../../ds/components/Button"
import { Field, TextInput } from "../../ds/components/Input"
import { useToast } from "../../ds/components/Toast"
import * as I from "../../ds/lib/icons"
import "./login.css"

/*
 * 登录页（#/login，应用默认入口）：独立全屏，无侧栏 / 顶栏。演示用模拟登录，无真实鉴权与路由守卫。
 * 默认钉钉扫码（假二维码 + 2 分钟有效期 + 过期遮罩）；可原地切换到账号登录；成功后 Toast →「#/tasks」。
 */
const QR_TTL = 120 // 秒
const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms))

/** 前端生成的假二维码矩阵（25×25，三角定位块 + 按种子伪随机填充），不引第三方依赖 */
function fakeQr(seed: number) {
  const N = 25
  let s = seed || 1
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff
  const m = Array.from({ length: N }, () =>
    Array.from({ length: N }, () => rnd() > 0.52),
  )
  const finder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++)
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r
        const cc = c0 + c
        if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue
        const edge = r === -1 || c === -1 || r === 7 || c === 7
        const ring = r === 0 || c === 0 || r === 6 || c === 6
        const core = r >= 2 && r <= 4 && c >= 2 && c <= 4
        m[rr][cc] = !edge && (ring || core)
      }
  }
  finder(0, 0)
  finder(0, N - 7)
  finder(N - 7, 0)
  return { N, m }
}

function QrCode({ seed }: { seed: number }) {
  const { N, m } = useMemo(() => fakeQr(seed), [seed])
  return (
    <svg
      className="login-qr__svg"
      viewBox={`0 0 ${N} ${N}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {m.flatMap((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} />
          ) : null,
        ),
      )}
    </svg>
  )
}

function success(toast: (m: string) => void) {
  toast("登录成功")
  window.location.hash = "/tasks"
}

/* ---------------- 钉钉扫码视图 ---------------- */
function QrView({ onSwitch }: { onSwitch: () => void }) {
  const toast = useToast()
  const [seed, setSeed] = useState(() => Date.now() % 9973)
  const [left, setLeft] = useState(QR_TTL)
  const [scanning, setScanning] = useState(false)
  useEffect(() => {
    if (left <= 0) return
    const t = window.setTimeout(() => setLeft((n) => n - 1), 1000)
    return () => window.clearTimeout(t)
  }, [left])
  const expired = left <= 0
  const refresh = (msg = true) => {
    setSeed((s) => (s * 31 + 7) % 9973)
    setLeft(QR_TTL)
    if (msg) toast("二维码已刷新")
  }
  // 演示：点击二维码模拟扫码成功
  const scan = async () => {
    if (expired || scanning) return
    setScanning(true)
    await wait(800)
    success(toast)
  }
  return (
    <div className="login-view login-view--qr">
      <div className="login-qr">
        <button
          type="button"
          className="login-qr__box"
          aria-label="钉钉登录二维码（演示：点击模拟扫码登录）"
          onClick={scan}
          disabled={expired}
        >
          <QrCode seed={seed} />
          {scanning && (
            <span className="login-qr__mask" role="status">
              <span className="login-qr__mask-text">扫码成功，登录中…</span>
            </span>
          )}
        </button>
        {expired && (
          <span className="login-qr__mask">
            <span className="login-qr__mask-text">二维码已过期</span>
            <Button variant="primary" onClick={() => refresh(false)}>
              点击刷新
            </Button>
          </span>
        )}
      </div>
      <p className="login-view__lead">请使用钉钉扫码登录</p>
      <p className="login-view__hint">
        二维码有效期 2 分钟 ·{" "}
        <Button variant="link" onClick={() => refresh()}>
          刷新
        </Button>
      </p>
      <div className="login-card__switch">
        <Button variant="link" onClick={onSwitch}>
          使用账号登录
        </Button>
      </div>
    </div>
  )
}

/* ---------------- 账号登录视图 ---------------- */
function AccountView({ onSwitch }: { onSwitch: () => void }) {
  const toast = useToast()
  const [account, setAccount] = useState("")
  const [pwd, setPwd] = useState("")
  const [show, setShow] = useState(false)
  const [err, setErr] = useState<{ account?: string; pwd?: string }>({})
  const [busy, setBusy] = useState(false)
  // ds TextInput 不转发 ref：按 id 聚焦
  const focus = (id: string) => document.getElementById(id)?.focus()
  useEffect(() => focus("login-account"), [])
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    const next = {
      account: account.trim() ? undefined : "请输入账号",
      pwd: pwd ? undefined : "请输入密码",
    }
    setErr(next)
    if (next.account) return focus("login-account")
    if (next.pwd) return focus("login-pwd")
    setBusy(true)
    await wait(600) // 演示：任意非空账号 / 密码均成功
    success(toast)
  }
  return (
    <form
      className="login-view login-view--account"
      onSubmit={submit}
      noValidate
    >
      <Field label="账号" required htmlFor="login-account" error={err.account}>
        <TextInput
          id="login-account"
          autoComplete="username"
          placeholder="请输入账号"
          value={account}
          error={!!err.account}
          onChange={(e) => (
            setAccount(e.target.value),
            err.account && setErr((x) => ({ ...x, account: undefined }))
          )}
        />
      </Field>
      <Field label="密码" required htmlFor="login-pwd" error={err.pwd}>
        <div className="login-pwd">
          <TextInput
            id="login-pwd"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            placeholder="请输入密码"
            value={pwd}
            error={!!err.pwd}
            onChange={(e) => (
              setPwd(e.target.value),
              err.pwd && setErr((x) => ({ ...x, pwd: undefined }))
            )}
          />
          <IconButton
            className="login-pwd__eye"
            icon={show ? I.IconEyeOff : I.IconEye}
            label={show ? "隐藏密码" : "显示密码"}
            size="row"
            onClick={() => setShow((v) => !v)}
          />
        </div>
      </Field>
      {/* ds：无图标时 loading 会隐藏文字只居中转圈；提交中传入图标位，指示器替换图标、文字「登录中…」保留 */}
      <Button
        variant="primary"
        type="submit"
        className="login-submit"
        icon={busy ? I.IconLoading : undefined}
        loading={busy}
        disabled={busy}
      >
        {busy ? "登录中…" : "登录"}
      </Button>
      <p className="login-view__hint">账号由管理员统一开通</p>
      <div className="login-card__switch">
        <Button variant="link" onClick={onSwitch}>
          使用钉钉扫码登录
        </Button>
      </div>
    </form>
  )
}

/* ---------------- 页面 ---------------- */
export function LoginPage() {
  // 刷新始终回到默认钉钉扫码视图（状态不持久化）
  const [mode, setMode] = useState<"qr" | "account">("qr")
  // 默认入口：空路由时地址栏规范为 #/login（不新增历史记录）
  useEffect(() => {
    if (!window.location.hash || window.location.hash === "#/")
      window.history.replaceState(null, "", "#/login")
  }, [])
  return (
    <div className="login">
      <header className="login__brand">
        <img
          src="/icons/logo_full.svg"
          alt="诺维北斗"
          className="login__logo"
        />
      </header>
      <section className="login__copy" aria-label="平台介绍">
        <h1 className="login__title text-[50px] font-[900]">
          让每一项工作，<span className="login__title-em">更高效</span>
        </h1>
        <p className="login__sub">
          连接全企业的人员、项目与数据，让协同与决策更清晰。
        </p>
      </section>
      <main className="login__main">
        <div className="login-card">
          <div className="login-card__head">
            <h2 className="login-card__title">欢迎登录</h2>
            <p className="login-card__sub">诺维北斗 · 企业智能工作台</p>
          </div>
          {/* 视图切换：卡内原地替换；切回扫码时重新挂载 → 二维码重新计时 */}
          {mode === "qr" ? (
            <QrView key="qr" onSwitch={() => setMode("account")} />
          ) : (
            <AccountView key="account" onSwitch={() => setMode("qr")} />
          )}
        </div>
      </main>
      <footer className="login__foot">© 2026 诺维北斗</footer>
    </div>
  )
}
