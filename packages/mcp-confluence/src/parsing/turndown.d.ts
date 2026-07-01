declare module "turndown" {
  export default class TurndownService {
    constructor(options?: Record<string, unknown>);
    turndown(html: string): string;
    use(plugin: (service: TurndownService) => void): TurndownService;
  }
}

declare module "@guyplusplus/turndown-plugin-gfm" {
  import type TurndownService from "turndown";
  export function gfm(service: TurndownService): void;
}

declare module "turndown-plugin-confluence-to-gfm" {
  import type TurndownService from "turndown";
  export function confluenceGfm(service: TurndownService): void;
}
