/* @refresh reload */
import { createRouter } from "@solidjs/router";
import { render } from "@solidjs/web";
import { QueryClientProvider } from "@tanstack/solid-query";

import { App } from "./App.tsx";
import { basePath } from "./base.ts";
import { routes } from "./routes.tsx";
import { queryClient } from "./state/queries.ts";
import { theme } from "./state/theme.ts";

import "./styles/index.css";

const Router = createRouter({ base: basePath, routes });

theme.init();

render(
  () => (
    <QueryClientProvider client={queryClient}>
      <Router>{(props) => <App>{props.children}</App>}</Router>
    </QueryClientProvider>
  ),
  document.getElementById("root")!,
);
