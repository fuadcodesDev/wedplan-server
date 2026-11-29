import type { RequestHandler } from "express";

export const uploadImage: RequestHandler = async (req, res, next) => {
  try {
    const file = req.file;
    const apiKey = process.env.IMGBB_API_KEY;

    if (!apiKey) {
      res.status(503).json({
        success: false,
        message: "Image upload is not configured on the server.",
      });
      return;
    }

    if (!file) {
      res.status(400).json({
        success: false,
        message: "Please select an image.",
      });
      return;
    }

    const formData = new FormData();

    const imageBlob = new Blob(
      [new Uint8Array(file.buffer)],
      { type: file.mimetype }
    );

    formData.append("image", imageBlob, file.originalname);

    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: formData,
      }
    );

    const result = await response.json() as {
      success?: boolean;
      data?: {
        display_url?: string;
        url?: string;
      };
      error?: {
        message?: string;
      };
    };

    if (!response.ok || !result.success || !result.data?.url) {
      res.status(502).json({
        success: false,
        message: result.error?.message || "Image hosting failed.",
      });
      return;
    }

    res.status(201).json({
      success: true,
      data: {
        url: result.data.display_url || result.data.url,
      },
    });
  } catch (error) {
    next(error);
  }
};