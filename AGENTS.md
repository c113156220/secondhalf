<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Application architecture
- Keep shared browser-persisted state in StoreProvider with schema validation and storage-event synchronization; both portals must read the same source to keep authorization decisions consistent.
- Scope athlete and enterprise shells to their respective parent routes and keep the root route as the identity selector; this separates portal navigation and onboarding.
- Persist reward completion markers atomically with EXP and badges to prevent duplicate rewards after navigation or reload.
- Treat localStorage authorization as a same-browser demonstration only, not a security boundary or multi-user access-control system.
- Maintain old public feature paths as redirects to athlete routes to preserve published links.
