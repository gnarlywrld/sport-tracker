import { Response } from 'express';
import { ActivityType, PrismaClient } from '@prisma/client';
import { parseGPX } from '../services/gpxParser';
import { AuthRequest } from '../middleware/auth';

const prisma = new PrismaClient();

export async function uploadActivity(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { title, type } = req.body;
    const file = req.file;

    if (!file) {
      res.status(400).json({ message: 'GPX soubor je povinný' });
      return;
    }
    if (!title) {
      res.status(400).json({ message: 'Pole title je povinné' });
      return;
    }
    if (!type || !Object.values(ActivityType).includes(type as ActivityType)) {
      res.status(400).json({ message: `Pole type musí být jedno z: ${Object.values(ActivityType).join(', ')}` });
      return;
    }

    const parsed = await parseGPX(file.buffer);

    const activity = await prisma.activity.create({
      data: {
        title,
        type: type as ActivityType,
        date: parsed.trackPoints[0].timestamp,
        duration: parsed.duration,
        distance: parsed.distance,
        elevationGain: parsed.elevationGain,
        avgPace: parsed.avgPace,
        avgHeartRate: parsed.avgHeartRate ?? null,
        userId,
        trackPoints: {
          create: parsed.trackPoints.map((tp) => ({
            lat: tp.lat,
            lng: tp.lng,
            elevation: tp.elevation ?? null,
            heartRate: tp.heartRate ?? null,
            timestamp: tp.timestamp,
          })),
        },
      },
      include: { trackPoints: false },
    });

    res.status(201).json(activity);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Chyba při zpracování souboru';
    res.status(422).json({ message });
  }
}

export async function getActivities(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const activities = await prisma.activity.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
    });
    res.json(activities);
  } catch {
    res.status(500).json({ message: 'Chyba při načítání aktivit' });
  }
}

export async function deleteActivity(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const id = parseInt(req.params.id, 10);

    if (isNaN(id)) {
      res.status(400).json({ message: 'Neplatné id aktivity' });
      return;
    }

    const activity = await prisma.activity.findUnique({ where: { id } });

    if (!activity) {
      res.status(404).json({ message: 'Aktivita nenalezena' });
      return;
    }
    if (activity.userId !== userId) {
      res.status(403).json({ message: 'Přístup odepřen' });
      return;
    }

    await prisma.trackPoint.deleteMany({ where: { activityId: id } });
    await prisma.activity.delete({ where: { id } });

    res.json({ message: 'Aktivita byla smazána' });
  } catch {
    res.status(500).json({ message: 'Chyba při mazání aktivity' });
  }
}

export async function getActivity(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const id = parseInt(req.params.id, 10);

    if (isNaN(id)) {
      res.status(400).json({ message: 'Neplatné id aktivity' });
      return;
    }

    const activity = await prisma.activity.findUnique({
      where: { id },
      include: { trackPoints: { orderBy: { timestamp: 'asc' } } },
    });

    if (!activity) {
      res.status(404).json({ message: 'Aktivita nenalezena' });
      return;
    }
    if (activity.userId !== userId) {
      res.status(403).json({ message: 'Přístup odepřen' });
      return;
    }

    res.json(activity);
  } catch {
    res.status(500).json({ message: 'Chyba při načítání aktivity' });
  }
}
