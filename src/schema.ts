export type GroupedCounts = Record<string, number>;

export enum Apps {
  RM = "RM",
  CLM = "CLM",
  ET = "ET",
}

export interface IUrl {
  individual: string;
  combined: Record<Apps, string>;
}

export interface IRequest {
  b64: string;
  keys: string[];
  app: Apps;
}

export interface IFinal extends IRequest {
  requestedTime: string;
  file: string;
  UserGUID?: string;
  isAIEnabled?: boolean;
  licence?: string;
}

export interface IExternal {
  id?: string;
  name?: string;
  NumberOfPages?: number;
  [key: string]: any;
}

export interface IData extends Omit<IFinal, "file" | "b64" | "keys"> {
  reqorigin: string;
  app: Apps;
  file: string;
  NumberOfPages?: number;
}

export const IForward = {
  request: {
    type: "object",
    properties: {
      b64: { type: "string" },
      keys: { type: "array", items: { type: "string" } },
      app: { type: "string" },
    },
    required: ["b64", "keys"],
    additionalProperties: true,
  },
  response: {
    type: "array",
    items: {
      type: "object",
      properties: {
        "Candidate Name": { type: "string" },
      },
      additionalProperties: true,
    },
  },
};
