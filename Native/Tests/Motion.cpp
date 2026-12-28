#include "KBMotion.h"
#include <assert.h>

#include <math.h>
#include <stdio.h>

int main()
{
    using namespace KB;
    Motion Car;
    assert(Car.Count() == 718);
    assert(Car.Point(-1).X == Car.Point(717).X);
    assert(Car.Point(718).Y == Car.Point(0).Y);
    double Length = 0;
    for(int I=0; I<Car.Count(); ++I)
    {
        auto A=Car.Point(I), B=Car.Point(I+1);
        Length += hypot(A.X-B.X,A.Y-B.Y);
        for(double Offset=-8.; Offset<=8.; Offset+=8.)
        {
            const auto Left=Car.Surface(I,1,Offset), Right=Car.Surface(I+1,0,Offset);
            assert(hypot(Left.X-Right.X,Left.Y-Right.Y)<1e-6);
            assert(fabs(Left.Height-Right.Height)<1e-6);
        }
    }
    assert(fabs(Length - 1435.52)<1.);
    for(int I=0;I<120;++I) Car.Step({1,0,0});
    assert(Car.Speed>18 && Car.Section>5 && Car.Laps==0);
    for (int FPS=30; FPS<=120; FPS*=2)
    {
        Motion Replay;
        for (int Frame=0; Frame<FPS*2; ++Frame)
            Replay.AdvanceFrame({1,0,0},1./FPS);
        assert(Replay.Ticks==120);
        assert(Replay.Current.X==Car.Current.X && Replay.Current.Y==Car.Current.Y);
        assert(Replay.Speed==Car.Speed);
    }
    Motion Stalled;
    Stalled.AdvanceFrame({1,0,0},30.);
    assert(Stalled.Ticks==9);
    auto Prior=Car.Current;
    Car.Step({1,0,1});
    assert(Car.Interpolate(0).X==Prior.X && Car.Current.Yaw>Prior.Yaw);
    for(int I=0;I<120;++I) Car.Step({0,1,0});
    assert(Car.Speed==0);

    Motion OffRoad;
    for(int I=0;I<900;++I) OffRoad.Step({1,0,0});
    assert(OffRoad.Invalid && OffRoad.BestTicks==0);
    assert(fabs(OffRoad.Offset)<=10);

    Motion Lap;
    for(int I=0;I<18000 && Lap.Laps<2;++I)
    {
        const auto Target=Motion::Point(Lap.Section+6);
        const double Error=atan2(Target.Y-Lap.Current.Y,Target.X-Lap.Current.X)-Lap.Current.Yaw;
        const double Steer=atan2(sin(Error),cos(Error))*1.85;
        Lap.Step({Lap.Speed<12?1.:0.,0,Steer});
        assert(!Lap.Invalid);
    }
    assert(Lap.Laps==2 && Lap.BestTicks>0);
    printf("Sunset %.2f m, %d clean laps, best %.2f s at test pace\n",Length,Lap.Laps,Lap.BestTicks*StepSeconds);
}
