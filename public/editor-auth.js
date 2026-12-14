import { adminPortal, fields as studentFields } from "./members.js";

export function editorResetLink() {
  const fragment = new URLSearchParams(location.hash.slice(1));
  if (fragment.has("reset") && fragment.has("email"))
    return { token: fragment.get("reset"), email: fragment.get("email") };
  return null;
}

export function showEditorAuth(
  form,
  title,
  t,
  signedIn,
  notice = "",
  state = {},
) {
  const external = state.external === true && !adminPortal;
  let { mode = "login", signup, reset } = state;
  const link = editorResetLink();
  if (link) {
    reset = link;
    mode = "reset";
    history.replaceState(null, "", location.pathname + location.search);
  }

  const passwordField = (label, name, attributes) =>
    `<label>${label}<input name="${name}" type="password" required ${attributes}></label>`;
  const newPassword =
    passwordField(
      t("New password", "新密码"),
      "password",
      'autocomplete="new-password" minlength="12" maxlength="128"',
    ) +
    passwordField(
      t("Confirm password", "确认密码"),
      "confirmation",
      'autocomplete="new-password" minlength="12" maxlength="128"',
    );
  const email = `<label>${t("Email address", "邮箱地址")}<input name="email" type="email" required maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false"></label>`;
  const pages = {
    login: {
      title: adminPortal
        ? t("Admin sign in", "管理员登录")
        : t("User sign in", "用户登录"),
      fields: `<label>${adminPortal ? t("Admin email or manager username", "管理员邮箱或主管用户名") : t("Email address", "邮箱地址")}<input name="username" ${adminPortal ? "" : 'type="email"'} required maxlength="254" autocomplete="username" autocapitalize="none" spellcheck="false"></label>${passwordField(t("Password", "密码"), "password", 'autocomplete="current-password"')}`,
      button: t("Sign in", "登录"),
      actions: `${adminPortal ? "" : `<button type="button" data-mode="signup">${external ? t("Request a user account", "申请用户账号") : t("User sign up", "用户注册")}</button>`}<button type="button" data-mode="forgot">${t("Forgot password?", "忘记密码？")}</button>`,
    },
    signup: {
      title: external
        ? t("Request a user account", "申请用户账号")
        : t("User registration", "用户注册"),
      fields:
        (external
          ? `<p>${t("Use a non-UF email and a 12–128 character password. Verify your email to send your application to the UFCSA President. You can sign in after approval.", "请使用非佛大邮箱和 12–128 位密码。验证邮箱后，申请将提交给 UFCSA 会长审核。审核通过后即可登录。")}</p><p><a href="/account">${t("Have an @ufl.edu email? Use regular sign-up.", "有 @ufl.edu 邮箱？请使用常规注册。")}</a></p>` +
            email
          : `<p>${t("Use your @ufl.edu email and a 12–128 character password.", "请使用 @ufl.edu 邮箱和 12–128 位密码。")}</p>` +
            email.replace(
              'type="email"',
              'type="email" pattern=".+@[uU][fF][lL][.][eE][dD][uU]" placeholder="name@ufl.edu"',
            )) +
        studentFields(t) +
        newPassword,
      button: t("Send verification code", "发送验证码"),
    },
    verify: {
      title: t("Verify your email", "验证邮箱"),
      fields: `<p>${external ? t("Enter the code emailed to you. If you already submitted a request, wait for the President’s review.", "请输入邮箱收到的验证码。如已提交申请，请等待会长审核。") : t("Check your inbox for the UFCSA code. If you already have an account, sign in or reset your password.", "请查收 UFCSA 发来的验证码。已有账号？请登录或重置密码。")}</p><label>${t("Verification code", "验证码")}<input name="code" required maxlength="8" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false"></label>`,
      button: external
        ? t("Verify and submit request", "验证并提交申请")
        : t("Verify and sign in", "验证并登录"),
      actions: `<button type="button" data-mode="signup">${t("Start again", "重新开始")}</button>`,
    },
    forgot: {
      title: t("Forgot password", "忘记密码"),
      fields: email,
      button: t("Send reset link", "发送重置链接"),
    },
    reset: {
      title: t("Reset password", "重置密码"),
      fields: newPassword,
      button: t("Set new password", "设置新密码"),
    },
  };
  const page = pages[mode];
  const back =
    mode === "login"
      ? ""
      : `<button type="button" data-mode="login">${t("Back to sign in", "返回登录")}</button>`;
  form.closest("section").classList.toggle("registration", mode === "signup");
  title.textContent = page.title;
  form.innerHTML = `${page.fields}<button class="btn">${page.button}</button>
    <div class="auth-links">${page.actions || ""}${back}</div>
    <div role="status"></div><div role="alert"></div>`;
  form.querySelector('[role="status"]').textContent = notice;

  function open(next, message) {
    mode = next;
    if (next !== "verify") signup = undefined;
    if (next !== "reset") reset = undefined;
    showEditorAuth(form, title, t, signedIn, message, {
      mode,
      signup,
      reset,
      external,
    });
    form.querySelector("input")?.focus();
  }

  for (const button of form.querySelectorAll("[data-mode]"))
    button.onclick = () => open(button.dataset.mode);

  form.onsubmit = async (event) => {
    event.preventDefault();
    const submit = event.submitter || form.querySelector("button:not([type])");
    if (submit.disabled) return;
    const status = form.querySelector('[role="status"]');
    const alert = form.querySelector('[role="alert"]');
    const fields = Object.fromEntries(new FormData(form));
    const currentMode = mode;
    if (
      (currentMode === "signup" || currentMode === "reset") &&
      fields.password !== fields.confirmation
    ) {
      alert.textContent = t(
        "The passwords must match.",
        "两次输入的密码必须相同。",
      );
      return;
    }
    const route = {
      login: "login",
      signup: external ? "request-signup" : "signup",
      verify: external ? "verify-request" : "verify-email",
      forgot: "forgot-password",
      reset: "reset-password",
    };
    const payload = { ...fields, portal: adminPortal ? "admin" : "student" };
    if (currentMode === "signup") {
      delete payload.password;
      delete payload.confirmation;
    }
    if (currentMode === "verify") Object.assign(payload, signup);
    if (currentMode === "reset") Object.assign(payload, reset);
    const buttons = [...form.querySelectorAll("button")];
    for (const button of buttons) button.disabled = true;
    alert.textContent = "";
    status.textContent = "";

    try {
      const response = await fetch("/api/" + route[currentMode], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        const errors = {
          student: t(
            "This email does not have user account access.",
            "此邮箱没有用户账号登录权限。",
          ),
          admin: t(
            "This account does not have admin access.",
            "该账号没有管理权限。",
          ),
          email: external
            ? t(
                "Enter a valid non-UF email address.",
                "请使用有效的非佛大邮箱。",
              )
            : t(
                "Check the email address. User signups require @ufl.edu.",
                "请检查邮箱。用户注册仅限 @ufl.edu。",
              ),
          profile: t(
            "Complete all required profile fields.",
            "请填写必填资料。",
          ),
          password: t(
            "Use 12–128 characters and confirm your password.",
            "请输入密码并确认。",
          ),
          code: t(
            "The code is incorrect or expired. Check it or start again.",
            "验证码不正确或已过期。请检查或重新开始。",
          ),
          reset: t(
            "This reset link is invalid or expired. Request a new one.",
            "重置链接无效或已过期，请重新申请。",
          ),
          duplicate: t(
            "That account already exists. Sign in or reset your password.",
            "该账号已存在。请登录或重置密码。",
          ),
          limit: t(
            "Too many attempts. Wait a minute and try again.",
            "尝试次数过多，请稍等一分钟再试。",
          ),
          unavailable: t(
            "Account email is unavailable. Contact the site administrator.",
            "账号邮件服务暂不可用，请联系网站管理员。",
          ),
        };
        alert.textContent =
          errors[result?.error] ||
          (response.status === 401
            ? t(
                "Incorrect email, username, or password.",
                "邮箱、用户名或密码错误。",
              )
            : t("Request failed. Try again.", "请求失败，请重试。"));
        return;
      }
      if (currentMode === "signup") {
        signup = fields;
        open("verify");
      } else if (currentMode === "verify" && result?.pending) {
        open(
          "login",
          t(
            "Email verified. Your request is with the UFCSA President. Sign in after approval.",
            "邮箱已验证，申请已提交给 UFCSA 会长。审核通过后即可登录。",
          ),
        );
      } else if (currentMode === "forgot") {
        open(
          "login",
          t(
            "If the account exists, check your email for a reset link.",
            "如果该账号存在，请在邮箱中查收重置链接。",
          ),
        );
      } else if (currentMode === "reset") {
        open(
          "login",
          t(
            "Password updated. Sign in with your new password.",
            "密码已更新，请使用新密码登录。",
          ),
        );
      } else if (result?.token) {
        const opened = await signedIn(result);
        if (opened) {
          mode = "login";
          signup = undefined;
        } else if (currentMode === "verify") {
          open(
            "login",
            t(
              "Account created. Sign in again to access your account.",
              "账号已创建，请重新登录打开编辑器。",
            ),
          );
        } else {
          alert.textContent = t(
            "Unable to load content. Try signing in again.",
            "无法加载内容，请重新登录。",
          );
        }
      }
    } catch {
      alert.textContent = t(
        "Cannot reach the account service.",
        "无法连接账号服务。",
      );
    } finally {
      for (const button of buttons) button.disabled = false;
    }
  };
}
