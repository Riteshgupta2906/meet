import { AzureBlobUpload, EgressClient, EncodedFileOutput } from 'livekit-server-sdk';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    const roomName = req.nextUrl.searchParams.get('roomName');

    /**
     * CAUTION:
     * for simplicity this implementation does not authenticate users and therefore allows anyone with knowledge of a roomName
     * to start/stop recordings for that room.
     * DO NOT USE THIS FOR PRODUCTION PURPOSES AS IS
     */

    if (roomName === null) {
      return new NextResponse('Missing roomName parameter', { status: 403 });
    }

    const {
      LIVEKIT_API_KEY,
      LIVEKIT_API_SECRET,
      LIVEKIT_URL,
      AZURE_ACCOUNT_NAME,
      AZURE_ACCOUNT_KEY,
      AZURE_CONTAINER_NAME,
    } = process.env;

    const hostURL = new URL(LIVEKIT_URL!);
    hostURL.protocol = 'https:';

    const egressClient = new EgressClient(hostURL.origin, LIVEKIT_API_KEY, LIVEKIT_API_SECRET);
   console.log('egressClient', egressClient); 
    const existingEgresses = await egressClient.listEgress({ roomName });
    console.log('existingEgresses', existingEgresses);  
    if (existingEgresses.length > 0 && existingEgresses.some((e) => e.status < 2)) {
      return new NextResponse('Meeting is already being recorded', { status: 409 });
    }

    const fileOutput = new EncodedFileOutput({
      filepath: `${new Date(Date.now()).toISOString()}-${roomName}.mp4`,
      output: {
        case: 'azure',
        value: new AzureBlobUpload({
          accountName: AZURE_ACCOUNT_NAME,
          accountKey: AZURE_ACCOUNT_KEY,
          containerName: AZURE_CONTAINER_NAME,
        }),
      },
    });
    console.log('fileOutput', fileOutput);    

    await egressClient.startRoomCompositeEgress(
      roomName,
      {
        file: fileOutput,
      },
      {
        layout: 'speaker',
      },
    );

    return new NextResponse(null, { status: 200 });
  } catch (error) {
    console.error('Error starting web egress:', error); 
    if (error instanceof Error) {
      return new NextResponse(error.message, { status: 500 });
    }
  }
}
