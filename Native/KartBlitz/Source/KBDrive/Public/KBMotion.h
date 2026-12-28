#pragma once

namespace KB
{
constexpr double StepSeconds = 1.0 / 60.0;
constexpr double HalfWidth = 8.0;

struct Sample { double X, Y, Height, Bank; };
struct Controls { double Throttle, Brake, Steering; };
struct Pose
{
    double X, Y, Height, Yaw, Pitch, Roll;
};

class KBDRIVE_API Motion
{
public:
    Motion();
    static int Count();
    static Sample Point(int Index);
    static Pose Surface(int Index, double Fraction, double Offset);
    void Step(Controls Input);
    double AdvanceFrame(Controls Input, double Seconds);
    Pose Interpolate(double Fraction) const;
    Pose Current{};
    double Speed = 0;
    double Steer = 0;
    double Offset = 0;
    int Section = 0;
    int Laps = 0;
    int Ticks = 0;
    int BestTicks = 0;
    bool Invalid = false;

private:
    Pose Previous{};
    int NextGate = 1;
    double SideSpeed = 0;
    double YawRate = 0;
    double Credit = 0;
    void Project();
};
}
