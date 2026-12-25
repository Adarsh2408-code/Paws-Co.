import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";

const mockAuthStorage = {
  getToken: jest.fn<Promise<string | null>, []>(),
  getRefreshToken: jest.fn<Promise<string | null>, []>(),
  saveToken: jest.fn<Promise<void>, [string]>(),
  saveRefreshToken: jest.fn<Promise<void>, [string]>(),
  clear: jest.fn<Promise<void>, []>(),
};

jest.mock("../utils/AuthStorage", () => ({
  AuthStorage: mockAuthStorage,
}));

jest.mock("../utils/CONSTANTS", () => ({
  API_BASE_URL: "http://localhost:5000/api/",
  API_TIMEOUT: 5000,
}));

import ApiClient, { setOnUnauthorizedCallback } from "../services/ApiClient";

function make401Error(config: InternalAxiosRequestConfig): AxiosError {
  const response = {
    status: 401,
    statusText: "Unauthorized",
    headers: {},
    config,
    data: { message: "Unauthorized" },
  } as AxiosResponse;
  return new AxiosError("Request failed with status code 401", "ERR_BAD_REQUEST", config, null, response);
}

describe("ApiClient 401 refresh deduplication", () => {
  const onUnauthorized = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    setOnUnauthorizedCallback(onUnauthorized);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    setOnUnauthorizedCallback(null);
  });

  it("deduplicates concurrent 401 responses into a single refresh call", async () => {
    let storedAccessToken = "expired-token";
    mockAuthStorage.getToken.mockImplementation(async () => storedAccessToken);
    mockAuthStorage.getRefreshToken.mockResolvedValue("valid-refresh");
    mockAuthStorage.saveToken.mockImplementation(async (nextToken: string) => {
      storedAccessToken = nextToken;
    });
    mockAuthStorage.saveRefreshToken.mockResolvedValue(undefined);

    const refreshSpy = jest.spyOn(axios, "post").mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      return {
        data: { accessToken: "new-access-token", refreshToken: "new-refresh-token" },
      } as AxiosResponse;
    });

    const adapterAttempts: Record<string, number> = {};
    ApiClient.defaults.adapter = async (config) => {
      const key = config.url ?? "unknown";
      adapterAttempts[key] = (adapterAttempts[key] ?? 0) + 1;
      if (adapterAttempts[key] === 1) {
        throw make401Error(config);
      }
      return {
        status: 200,
        statusText: "OK",
        headers: {},
        config,
        data: { succeeded: true, data: { url: key, auth: config.headers.Authorization } },
      } as AxiosResponse;
    };

    const [r1, r2, r3] = await Promise.all([
      ApiClient.get("/orders"),
      ApiClient.get("/wishlist"),
      ApiClient.get("/pet-profiles"),
    ]);

    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(mockAuthStorage.saveToken).toHaveBeenCalledWith("new-access-token");
    expect(mockAuthStorage.saveRefreshToken).toHaveBeenCalledWith("new-refresh-token");
    expect(r1.data).toEqual({ url: "/orders", auth: "Bearer new-access-token" });
    expect(r2.data).toEqual({ url: "/wishlist", auth: "Bearer new-access-token" });
    expect(r3.data).toEqual({ url: "/pet-profiles", auth: "Bearer new-access-token" });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("clears auth and triggers logout once when refresh fails (no infinite retry loop)", async () => {
    mockAuthStorage.getToken.mockResolvedValue("expired-token");
    mockAuthStorage.getRefreshToken.mockResolvedValue("revoked-refresh");
    mockAuthStorage.clear.mockResolvedValue(undefined);

    const refreshSpy = jest.spyOn(axios, "post").mockRejectedValue(new Error("Refresh failed"));

    let callCount = 0;
    ApiClient.defaults.adapter = async (config) => {
      callCount += 1;
      throw make401Error(config);
    };

    await expect(ApiClient.get("/Orders")).rejects.toThrow();

    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(callCount).toBe(1);
    expect(mockAuthStorage.clear).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});
