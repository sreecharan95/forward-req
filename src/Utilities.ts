import { Apps, IUrl, IData, GroupedCounts } from "./schema";

export const externalServerUrl: IUrl = {
  individual: "https://test.app.com:443/www/",
  combined: {
    [Apps.RM]: "https://test.app.com:443/resume/www/",
    [Apps.ET]: "https://test.app.com:443/receipt/www/",
    [Apps.CLM]: "https://test.app.com:443/contract/www/",
  },
};

export const groupedArray = (arrayOfObjects: any[]) =>
  arrayOfObjects.reduce(
    (acc, obj) => {
      if (obj.hasOwnProperty("NumberOfPages")) {
        acc.pagesNumber.push(obj);
      } else {
        acc.finalResponse.push(obj);
      }
      return acc;
    },
    { pagesNumber: [], finalResponse: [] }
  );

export function convertDate(input: string) {
  const regex = /^\d{2}-\d{2}-\d{4} \d{2}:\d{2}:\d{2}$/;
  if (!!input) {
    if (regex.test(input)) {
      return input;
    } else {
      const date = new Date(input);
      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, "0");
      const minutes = String(date.getMinutes()).padStart(2, "0");
      const seconds = String(date.getSeconds()).padStart(2, "0");
      return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
    }
  } else {
    return "";
  }
}

export const getFinalURL = (app: Apps) => {
  return (
    externalServerUrl.combined?.[
      app as keyof typeof externalServerUrl.combined
    ] || externalServerUrl.individual
  );
};

export const getRequestCounts = (data: Partial<IData>[]): GroupedCounts =>
  data.reduce((acc: GroupedCounts, item: any) => {
    const composite = `${item.origin}-${item.app}`;
    if (!acc[composite]) {
      acc[composite] = 0;
    }
    acc[composite]++;
    return acc;
  }, {});

export function getRequiredKeys<T extends Record<string, any>>(
  obj: T,
  requiredKeys: string[]
): Partial<T> {
  if (typeof obj !== "object" || obj === null) {
    throw new Error("Request must be a valid object");
  }
  return Object.keys(obj).reduce((acc, key) => {
    if (requiredKeys.includes(key)) {
      acc[key as keyof T] = obj[key];
    }
    return acc;
  }, {} as Partial<T>);
}

export const MAX_REQUEST_COUNTS = (licence?: string) => {
  return licence === "Enterprise" ? 1000 : 500;
};

export const getTodayDate = () => {
  const today = new Date();
  const day = String(today.getDate()).padStart(2, "0");
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const year = today.getFullYear();
  const hours = String(today.getHours()).padStart(2, "0");
  const minutes = String(today.getMinutes()).padStart(2, "0");
  const seconds = String(today.getSeconds()).padStart(2, "0");
  return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
};
