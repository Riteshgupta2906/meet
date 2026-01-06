import { AzureBlobUpload, EgressClient, EncodedFileOutput, RoomServiceClient } from 'livekit-server-sdk';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    const roomName = req.nextUrl.searchParams.get('roomName');

    if (!roomName) {
      return new NextResponse('Missing roomName parameter', { status: 400 });
    }

    const {
      LIVEKIT_API_KEY,
      LIVEKIT_API_SECRET,
      LIVEKIT_URL,
      AZURE_ACCOUNT_NAME,
      AZURE_ACCOUNT_KEY,
      AZURE_CONTAINER_NAME,
    } = process.env;

    if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
      return new NextResponse('Missing LiveKit credentials', { status: 500 });
    }

    const hostURL = new URL(LIVEKIT_URL);
    hostURL.protocol = 'https:';

    // 1. Initialize Clients
    const egressClient = new EgressClient(hostURL.origin, LIVEKIT_API_KEY, LIVEKIT_API_SECRET);
    const roomService = new RoomServiceClient(hostURL.origin, LIVEKIT_API_KEY, LIVEKIT_API_SECRET);

    // 2. Find a video track to record
    // We need an active track to perform a TrackEgress.
    const participants = await roomService.listParticipants(roomName);
    let trackIdToRecord: string | undefined;

    for (const p of participants) {
      const videoTrack = p.tracks.find((t) => t.source === 1 || t.type === 2); // Source 1 = Camera, Type 2 = Video
      if (videoTrack) {
        trackIdToRecord = videoTrack.sid;
        break;
      }
    }

    if (!trackIdToRecord) {
      return new NextResponse('No active video track found in room to test recording. Please join and publish video.', { status: 404 });
    }

    // 3. Prepare Output
    const fileOutput = new EncodedFileOutput({
      filepath: `debug-test-${new Date().toISOString()}-${roomName}.mp4`,
      output: {
        case: 'azure',
        value: new AzureBlobUpload({
          accountName: AZURE_ACCOUNT_NAME || '',
          accountKey: AZURE_ACCOUNT_KEY || '',
          containerName: AZURE_CONTAINER_NAME || '',
        }),
      },
    });

    console.log('Starting Test Track Egress...', { roomName, trackId: trackIdToRecord });

    // 4. Start Track Egress
    const info = await egressClient.startTrackEgress(
      roomName,
      fileOutput,
      trackIdToRecord
    );

    return NextResponse.json({
      message: 'Track Egress Started',
      egressId: info.egressId,
      trackId: trackIdToRecord,
      details: 'Check server logs or egress status for updates.'
    });

  } catch (error) {
    console.error('Test Egress Failed:', error);
    if (error instanceof Error) {
      return new NextResponse(`Test Failed: ${error.message}`, { status: 500 });
    }
    return new NextResponse('Unknown error', { status: 500 });
  }
}
