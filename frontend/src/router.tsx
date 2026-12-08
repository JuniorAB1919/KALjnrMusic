import { QueryClient } from "@tanstack/react-query";
import { createRoute, createRouter, lazyRouteComponent } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

const activeRouteTree = import.meta.env.DEV
  ? routeTree.addChildren([
      ...Object.values(routeTree.children ?? {}),
      createRoute({
        getParentRoute: () => routeTree,
        path: "dev/provider-spike",
        component: lazyRouteComponent(() => import("./dev/provider-spike"), "ProviderSpikePage"),
      }),
    ])
  : routeTree;

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree: activeRouteTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};
