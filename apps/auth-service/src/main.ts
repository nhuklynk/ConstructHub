import { bootstrap } from "@constructhub/service-kit";
import { AppModule } from "./app.module";

void bootstrap(AppModule, "AUTH_SERVICE_PORT", 3100);
