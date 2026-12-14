# DSH compatibility

The supported versions include DSH 0.2.1-alpha.1, compatible 0.2 releases, and DSH 0.3.0-rc.2. The verified upstream revisions are `5badb15009ae1756c3afe0ae0cef1faafc290ccc` for 0.2 and `c2cdf419bb3a33e21dccc0879a1072cc2f5e9ac1` for RC.2.

DSH retains its built-in answer panel for active questions and its recorded outcome for settled questions. Recovery offers a follow-up for interrupted legacy questions with valid arguments.

Declared DSH dependencies and browser injection packages match the current package inventory. Removed runtime and invariant packages are no longer declared.

Install the fixed commit reachable from the repository main branch through dsh plugin. The shared environment stores full commit ids; local source paths are not portable plugin pins.

The Git package includes the runtime files in `lib/`. The installed DSH profile provides the declared peers.

兼容范围包括 DSH 0.2.1-alpha.1、兼容的 0.2 版本和 DSH 0.3.0-rc.2。尚可回答或已有结算结果的提问保留原生面板和记录。插件从固定 Git 提交安装，安装运行所需的 `lib/` 文件随源码交付。
