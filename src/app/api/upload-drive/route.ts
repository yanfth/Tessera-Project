// src/app/api/upload-drive/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';
import { Readable } from 'stream';

interface ScriptUploadPayloadItem {
  name: string;
  mimeType: string;
  base64: string;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const sessionName = (formData.get('sessionName') as string) || `TesseraSession_${Date.now()}`;
    const existingFolderId = (formData.get('folderId') as string) || null;
    const rawFiles = formData.getAll('photos') as File[];
    const finalFrameFile = formData.get('finalFrame') as File | null;

    if ((!rawFiles || rawFiles.length === 0) && !finalFrameFile) {
      return NextResponse.json(
        { success: false, error: 'Tidak ada file foto yang dikirim.' },
        { status: 400 }
      );
    }

    const parentFolderId = process.env.GOOGLE_DRIVE_PARENT_FOLDER_ID || '';
    const scriptWebhookUrl = process.env.GOOGLE_SCRIPT_WEBHOOK_URL;

    // ========================================================================
    // MODE 1 (PALING MUDAH): Google Apps Script Web App
    // ========================================================================
    if (scriptWebhookUrl && !scriptWebhookUrl.includes('ISI_URL_APPS_SCRIPT')) {
      const toBase64Item = async (
        file: File,
        fileName: string
      ): Promise<ScriptUploadPayloadItem> => {
        const arrayBuffer = await file.arrayBuffer();
        return {
          name: fileName,
          mimeType: file.type || 'image/jpeg',
          base64: Buffer.from(arrayBuffer).toString('base64'),
        };
      };

      const encodedRawFiles = await Promise.all(
        rawFiles.map((file, idx) => toBase64Item(file, `RAW_SLOT_${idx + 1}_${sessionName}.jpg`))
      );

      const encodedFinalFrame = finalFrameFile
        ? await toBase64Item(finalFrameFile, `FINAL_FRAME_${sessionName}.jpg`)
        : null;

      const scriptRes = await fetch(scriptWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionName,
          parentFolderId,
          folderId: existingFolderId,
          files: encodedRawFiles,
          finalFrame: encodedFinalFrame,
        }),
        redirect: 'follow',
      });

      const responseText = await scriptRes.text();
      let scriptData;
      try {
        scriptData = JSON.parse(responseText);
      } catch {
        throw new Error(
          'Respons Google Apps Script bukan JSON valid. Pastikan Deployment disetel "Who has access: Anyone".'
        );
      }

      if (!scriptRes.ok || !scriptData.success) {
        throw new Error(scriptData.error || 'Gagal mengunggah via Google Apps Script.');
      }

      return NextResponse.json({
        success: true,
        folderId: scriptData.folderId || existingFolderId,
        folderLink: scriptData.folderLink || null,
        uploadedCount:
          (scriptData.files?.length || 0) + (scriptData.finalFrameFile ? 1 : 0),
        files: scriptData.files || [],
        finalFrameFile: scriptData.finalFrameFile || null,
      });
    }

    // ========================================================================
    // MODE 2 & 3 (FALLBACK): OAuth 2.0 Refresh Token atau Service Account
    // ========================================================================
    const oauthClientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
    const oauthClientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
    const oauthRefreshToken = process.env.GOOGLE_OAUTH_REFRESH_TOKEN;
    const hasOAuth = Boolean(oauthClientId && oauthClientSecret && oauthRefreshToken && parentFolderId);

    const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

    const isServiceAccountPlaceholder =
      !clientEmail ||
      !privateKey ||
      !parentFolderId ||
      privateKey.includes('ISI_PRIVATE_KEY_ANDA_DI_SINI') ||
      clientEmail.includes('nama-service-account') ||
      parentFolderId.includes('ID_FOLDER_UTAMA_ANDA');

    if (!hasOAuth && isServiceAccountPlaceholder) {
      return NextResponse.json({
        success: false,
        isPlaceholder: true,
        error:
          'Kredensial Google Drive di .env.local belum lengkap. Silakan isi GOOGLE_SCRIPT_WEBHOOK_URL.',
      });
    }

    let drive;

    if (hasOAuth) {
      const oauth2Client = new google.auth.OAuth2(
        oauthClientId,
        oauthClientSecret,
        'https://developers.google.com/oauthplayground'
      );
      oauth2Client.setCredentials({
        refresh_token: oauthRefreshToken,
      });
      drive = google.drive({ version: 'v3', auth: oauth2Client });
    } else {
      const auth = new google.auth.GoogleAuth({
        credentials: {
          client_email: clientEmail,
          private_key: privateKey,
        },
        scopes: ['https://www.googleapis.com/auth/drive.file'],
      });
      drive = google.drive({ version: 'v3', auth });
    }

    let sessionFolderId = existingFolderId;
    let folderWebViewLink: string | null = null;

    if (!sessionFolderId) {
      const folderResponse = await drive.files.create({
        requestBody: {
          name: sessionName,
          mimeType: 'application/vnd.google-apps.folder',
          parents: [parentFolderId],
        },
        supportsAllDrives: true,
        fields: 'id, webViewLink',
      });

      sessionFolderId = folderResponse.data.id || null;
      folderWebViewLink = folderResponse.data.webViewLink || null;

      if (!sessionFolderId) {
        throw new Error('Gagal membuat sub-folder sesi di Google Drive.');
      }

      await drive.permissions.create({
        fileId: sessionFolderId,
        supportsAllDrives: true,
        requestBody: {
          role: 'reader',
          type: 'anyone',
        },
      });
    } else {
      const existingFolderMeta = await drive.files.get({
        fileId: sessionFolderId,
        supportsAllDrives: true,
        fields: 'id, webViewLink',
      });
      folderWebViewLink = existingFolderMeta.data.webViewLink || null;
    }

    const uploadSingleToDrive = async (file: File, fileName: string) => {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const uploadedFile = await drive.files.create({
        requestBody: {
          name: fileName,
          parents: [sessionFolderId as string],
        },
        media: {
          mimeType: file.type || 'image/jpeg',
          body: Readable.from(buffer),
        },
        supportsAllDrives: true,
        fields: 'id, name, webViewLink, webContentLink',
      });

      return {
        id: uploadedFile.data.id || '',
        name: uploadedFile.data.name || fileName,
        webViewLink:
          uploadedFile.data.webViewLink ||
          `https://drive.google.com/file/d/${uploadedFile.data.id}/view`,
        webContentLink: uploadedFile.data.webContentLink || undefined,
      };
    };

    const uploadedRawFiles =
      rawFiles && rawFiles.length > 0
        ? await Promise.all(
            rawFiles.map((file, index) =>
              uploadSingleToDrive(file, `RAW_SLOT_${index + 1}_${sessionName}.jpg`)
            )
          )
        : [];

    const uploadedFinalFrame = finalFrameFile
      ? await uploadSingleToDrive(finalFrameFile, `FINAL_FRAME_${sessionName}.jpg`)
      : null;

    return NextResponse.json({
      success: true,
      folderId: sessionFolderId,
      folderLink: folderWebViewLink,
      uploadedCount: uploadedRawFiles.length + (uploadedFinalFrame ? 1 : 0),
      files: uploadedRawFiles,
      finalFrameFile: uploadedFinalFrame,
    });
  } catch (error: unknown) {
    console.error('Google Drive Upload Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown Server Error';
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
  }
}
