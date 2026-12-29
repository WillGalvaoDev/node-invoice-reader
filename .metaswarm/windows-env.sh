# Loaded through BASH_ENV (set in .claude/settings.local.json) by bash scripts run from Claude Code.
# Works around three metaswarm 0.99.6 problems on Windows; does nothing on other systems.
case "${OSTYPE:-}" in
  msys*|cygwin*)
    # 1. jq prints CRLF, so metaswarm misreads its config and drops every external adapter.
    jq() { command jq --binary "$@"; }
    # 2. agy fails without USERPROFILE, so metaswarm reports "not signed in" (see win-bin/agy).
    _ms_win_bin="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/win-bin"
    case ":$PATH:" in *":$_ms_win_bin:"*) ;; *) PATH="$_ms_win_bin:$PATH" ;; esac
    unset _ms_win_bin
    # 3. git prints C:/... where metaswarm requires /c/..., so coding runs are refused.
    #    Only for metaswarm's own scripts, and only for rev-parse path queries.
    case "${0//\\//}" in
      */metaswarm/*)
        git() {
          case " $* " in
            *" rev-parse "*"--path-format=absolute "*|*" rev-parse "*"--show-toplevel "*)
              local out rc=0
              out="$(command git "$@")" || rc=$?
              if [[ "$out" =~ ^[A-Za-z]:/ && "$out" != *$'\n'* ]]; then out="$(cygpath -u "$out")"; fi
              [ -z "$out" ] || printf '%s\n' "$out"
              return "$rc" ;;
            *) command git "$@" ;;
          esac
        }
        ;;
    esac
    ;;
esac
