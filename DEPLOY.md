# 部署指南 (Deployment Guide)

本项目是一个纯静态 Web 项目，可以在任何支持静态文件服务的服务器上运行。但由于使用了 **Seeso SDK (眼动追踪)**，有以下关键限制需要注意。

## 核心限制

1.  **HTTPS 是必须的**
    *   为了访问摄像头，现代浏览器强制要求页面必须在 **Secure Context** 下运行。
    *   即：必须使用 `https://` 协议，或者 `http://localhost` (仅限本机)。
    *   如果你通过局域网 IP (如 `http://192.168.1.100:8000`) 访问，摄像头权限会被浏览器拦截，导致功能无法使用。

2.  **License Key 绑定**
    *   Seeso 的 License Key 通常绑定了特定的域名或 Bundle ID。
    *   如果你的 Key 是免费版，通常支持 `localhost`。
    *   如果你要在其他域名或 IP 上使用，需要在 [Seeso Console](https://console.seeso.io/) 申请对应的 Key。

## 如何部署到其他电脑

### 方法一：直接拷贝运行 (推荐)

如果你只是想把项目搬到另一台电脑上演示：

1.  **拷贝文件**：将整个项目文件夹拷贝到目标电脑。
2.  **启动服务**：在目标电脑上启动一个本地服务器。
    *   如果你有 Python: `python -m http.server 8000`
    *   如果你有 Node.js: `npx serve .`
3.  **访问**：打开浏览器访问 `http://localhost:8000/login.html`。
4.  **配置 Key**：
    *   编辑 `config.json` 填入你的 Key。
    *   或者直接在 URL 后加参数：`http://localhost:8000/login.html?license=YOUR_KEY`

### 方法二：局域网/公网部署

如果你想在一台电脑上运行服务，其他设备（如手机、同事电脑）通过网络访问：

1.  **配置 HTTPS**：
    *   这是最麻烦的一步。你需要为你的 IP 或域名配置 SSL 证书。
    *   **临时方案 (ngrok)**: 使用 `ngrok` 将本地 8000 端口暴露到公网 HTTPS。
        ```bash
        ngrok http 8000
        ```
        这会给你一个 `https://xxxx.ngrok.io` 的地址，任何设备都能访问且支持摄像头。
2.  **更新 License Key**：
    *   去 Seeso 后台，添加你部署的域名（如 `xxxx.ngrok.io` 或你的公网 IP）。
    *   获取新的 Key，填入 `config.json`。

## 常见问题

*   **报错 "Camera permission denied"**：
    *   检查是否允许了浏览器摄像头权限。
    *   检查地址栏是否是 `https://` 或 `localhost`。如果是 `http://192.168...` 是不行的。
*   **报错 "License key is invalid"**：
    *   检查 Key 是否正确。
    *   检查当前访问的域名是否在 Seeso 后台注册过。
