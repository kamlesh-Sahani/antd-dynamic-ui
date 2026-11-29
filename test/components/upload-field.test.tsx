import { describe, it, expect, vi, beforeEach } from "vitest";
import { uploadFileToS3, uploadFileToServer, deleteUploadedFiles } from "../../src/components/form/upload/uploadService";
import { api, uploadApi } from "../../src/utils/api";

describe("uploadService (S3 & Server modes)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("uploads directly to server via multipart FormData with custom fieldName and extraData", async () => {
    const postSpy = vi.spyOn(uploadApi, "uploadFile").mockResolvedValue({
      data: {
        success: true,
        data: {
          url: "https://res.cloudinary.com/demo/image/upload/team-logo.png",
          key: "bgmi-tournament/teams/logo1",
        },
      },
    } as any);

    const file = new File(["png-bytes"], "logo.png", { type: "image/png" });
    const result = await uploadFileToServer(
      file,
      {
        url: "/api/v1/team/upload-logo",
        fieldName: "logo",
        extraData: { tag: "APX" },
      },
      { folder: "teams" }
    );

    expect(postSpy).toHaveBeenCalledTimes(1);
    const [calledUrl, calledFormData] = postSpy.mock.calls[0];
    expect(calledUrl).toBe("/api/v1/team/upload-logo");
    expect((calledFormData as FormData).get("logo")).toBe(file);
    expect((calledFormData as FormData).get("tag")).toBe("APX");
    expect((calledFormData as FormData).get("folder")).toBe("teams");
    expect(result).toEqual({
      url: "https://res.cloudinary.com/demo/image/upload/team-logo.png",
      key: "bgmi-tournament/teams/logo1",
    });
  });

  it("uses dynamic s3Config URLs when provided and skips verify when skipVerify is true", async () => {
    const postSpy = vi.spyOn(api, "post").mockResolvedValue({
      data: {
        data: {
          url: "https://bucket.s3.amazonaws.com/",
          fields: { policy: "abc" },
          key: "teams/logo.png",
        },
      },
    } as any);

    // Mock XMLHttpRequest for direct S3 POST
    const xhrMock = {
      open: vi.fn(),
      send: vi.fn(function (this: any) {
        this.status = 204;
        this.onload?.();
      }),
      upload: { onprogress: null as any },
    };
    vi.stubGlobal("XMLHttpRequest", function () {
      return xhrMock;
    } as any);

    const file = new File(["hello"], "logo.png", { type: "image/png" });
    const res = await uploadFileToS3(
      file,
      { folder: "teams" },
      {
        presignedUrl: "/api/v1/storage/presign",
        skipVerify: true,
      }
    );

    expect(postSpy).toHaveBeenCalledWith("/api/v1/storage/presign", {
      filename: "logo.png",
      contentType: "image/png",
      folder: "teams",
    });
    expect(postSpy).toHaveBeenCalledTimes(1); // verify skipped
    expect(res).toEqual({
      url: "https://bucket.s3.amazonaws.com/teams/logo.png",
      key: "teams/logo.png",
    });

    await deleteUploadedFiles(["teams/logo.png"], {
      uploadMode: "s3",
      s3Config: { deleteUrl: "/api/v1/storage/remove" },
    });
    expect(postSpy).toHaveBeenLastCalledWith("/api/v1/storage/remove", {
      keys: ["teams/logo.png"],
    });
  });
});
