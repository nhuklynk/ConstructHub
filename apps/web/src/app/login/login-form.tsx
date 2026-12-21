"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">ConstructHub</CardTitle>
        <CardDescription>Đăng nhập bằng tài khoản nội bộ</CardDescription>
      </CardHeader>
      <CardContent>
        {/* A plain form action: it posts even before JavaScript loads, and never puts the password in the URL. */}
        <form action={action} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="email">Tên đăng nhập hoặc email</Label>
            <Input id="email" name="email" autoComplete="username" required defaultValue={state.email} key={state.email} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Mật khẩu</Label>
            <Input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <Button type="submit" disabled={pending}>
            {pending ? "Đang đăng nhập…" : "Đăng nhập"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
