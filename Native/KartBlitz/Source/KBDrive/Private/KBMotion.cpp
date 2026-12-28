#include "KBMotion.h"
#include <math.h>

namespace KB
{
namespace
{
#include "Sunset.inl"
double Limit(double X, double Bound) { return fmax(-Bound, fmin(X, Bound)); }
double Unit(double X) { return fmax(0., fmin(1., X)); }
double Mix(double A, double B, double T) { return A + (B - A) * T; }
}

int Motion::Count() { return int(sizeof(Road) / sizeof(Road[0])); }
Sample Motion::Point(int Index) { return Road[(Index % Count() + Count()) % Count()]; }

Pose Motion::Surface(int Index, double Fraction, double Lateral)
{
    const Sample A = Point(Index), B = Point(Index + 1);
    const Sample Before = Point(Index - 1), After = Point(Index + 2);
    const double DX = Mix(B.X - Before.X, After.X - A.X, Fraction);
    const double DY = Mix(B.Y - Before.Y, After.Y - A.Y, Fraction);
    const double DZ = Mix(B.Height - Before.Height, After.Height - A.Height, Fraction);
    const double Heading = atan2(DY, DX);
    const double Bank = Mix(A.Bank, B.Bank, Fraction);
    return {Mix(A.X, B.X, Fraction) - Lateral * sin(Heading),
            Mix(A.Y, B.Y, Fraction) + Lateral * cos(Heading),
            Mix(A.Height, B.Height, Fraction) + Bank * Lateral,
            Heading, atan2(DZ, hypot(DX, DY)), -atan(Bank)};
}

Motion::Motion()
{
    Current = Previous = Surface(0, 0, 0);
}

double Motion::AdvanceFrame(Controls Input, double Seconds)
{
    // Bound catch-up after a stall so a delayed frame cannot run a whole lap.
    Credit += fmax(0., fmin(.15, Seconds));
    while (Credit >= StepSeconds)
    {
        Step(Input);
        Credit -= StepSeconds;
    }
    return Credit / StepSeconds;
}

void Motion::Step(Controls Input)
{
    Previous = Current;
    ++Ticks;
    const double H = StepSeconds;
    const double Brake = Unit(Input.Brake);
    Steer += (Limit(Input.Steering, 1) - Steer) * (1 - exp(-12 * H));
    const bool Grass = fabs(Offset) > HalfWidth;
    const double Grip = Grass ? .48 : 1.;
    const double Drive = 12 * Unit(Input.Throttle) * (1 - Brake);
    const double Drag = .9 + .0018 * Speed * Speed + (Grass ? .65 * Speed : 0);
    Speed = fmax(0., Speed + H * (Drive - Brake * 24 * Grip - Drag - 9.81 * sin(Current.Pitch)));

    // Rate-limited arcade steering. Front hub animation does not feed back into the chassis.
    const double LateralLimit = (19 + .003 * Speed * Speed) * Grip;
    const double DesiredRate = Limit(Speed * tan(.28 * Steer) / 2.9, LateralLimit / fmax(1., Speed));
    YawRate += (DesiredRate - YawRate) * (1 - exp(-10 * H));
    Current.Yaw += H * YawRate;
    SideSpeed += H * (-YawRate * Speed - 7.5 * Grip * SideSpeed);
    const double C = cos(Current.Yaw), S = sin(Current.Yaw);
    Current.X += H * (Speed * C - SideSpeed * S);
    Current.Y += H * (Speed * S + SideSpeed * C);
    Project();
}

void Motion::Project()
{
    // Restrict the search to reachable segments. Nearby bends cannot steal progress.
    double Best = 1e20, Fraction = 0;
    int Delta = 0;
    for (int D = -4; D <= 4; ++D)
    {
        const Sample A = Point(Section + D), B = Point(Section + D + 1);
        const double X = B.X - A.X, Y = B.Y - A.Y;
        const double T = Unit(((Current.X - A.X) * X + (Current.Y - A.Y) * Y) / (X * X + Y * Y));
        const double EX = Current.X - A.X - T * X, EY = Current.Y - A.Y - T * Y;
        const double Dist = EX * EX + EY * EY;
        if (Dist < Best) { Best = Dist; Fraction = T; Delta = D; }
    }
    const int Old = Section;
    Section = (Section + Delta + Count()) % Count();
    const Pose Center = Surface(Section, Fraction, 0);
    Offset = (Current.Y - Center.Y) * cos(Center.Yaw) - (Current.X - Center.X) * sin(Center.Yaw);
    if (fabs(Offset) > HalfWidth) Invalid = true;
    if (fabs(Offset) > HalfWidth + 2)
    {
        Offset = Limit(Offset, HalfWidth + 2);
        Current.X = Center.X - sin(Center.Yaw) * Offset;
        Current.Y = Center.Y + cos(Center.Yaw) * Offset;
        Speed *= .91;
        SideSpeed = 0;
    }
    const double Relative = Current.Yaw - Center.Yaw;
    Current.Height = Center.Height - Offset * tan(Center.Roll);
    Current.Pitch = Center.Pitch * cos(Relative) - Center.Roll * sin(Relative);
    Current.Roll = Center.Roll * cos(Relative) + Center.Pitch * sin(Relative);

    if (Delta <= 0) return;
    const int Gate = Count() * NextGate / 8;
    if (NextGate < 8 && Old < Gate && Section >= Gate) ++NextGate;
    if (Section < Old && NextGate == 8)
    {
        if (!Invalid && (!BestTicks || Ticks < BestTicks)) BestTicks = Ticks;
        ++Laps;
        Ticks = 0;
        Invalid = false;
        NextGate = 1;
    }
}

Pose Motion::Interpolate(double Fraction) const
{
    const double T = Unit(Fraction);
    return {Mix(Previous.X, Current.X, T), Mix(Previous.Y, Current.Y, T),
            Mix(Previous.Height, Current.Height, T), Mix(Previous.Yaw, Current.Yaw, T),
            Mix(Previous.Pitch, Current.Pitch, T), Mix(Previous.Roll, Current.Roll, T)};
}
}
