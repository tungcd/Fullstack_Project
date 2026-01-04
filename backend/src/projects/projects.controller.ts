import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
} from "@nestjs/common";
import { ProjectsService } from "./projects.service";
import {
  CreateProjectDto,
  UpdateProjectDto,
  AddProjectMemberDto,
} from "./dto/project.dto";
import { JwtAuthGuard } from "@/auth/guards/jwt-auth.guard";

@Controller("projects")
@UseGuards(JwtAuthGuard)
export class ProjectsController {
  constructor(private projectsService: ProjectsService) {}

  @Get()
  findAll(@Req() req) {
    return this.projectsService.findAll(req.user.sub, req.user.role);
  }

  @Get(":id")
  findOne(@Param("id") id: string, @Req() req) {
    return this.projectsService.findOne(id, req.user.sub, req.user.role);
  }

  @Post()
  create(@Body() dto: CreateProjectDto, @Req() req) {
    return this.projectsService.create(dto, req.user.sub);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body() dto: UpdateProjectDto, @Req() req) {
    return this.projectsService.update(id, dto, req.user.sub, req.user.role);
  }

  @Delete(":id")
  remove(@Param("id") id: string, @Req() req) {
    return this.projectsService.remove(id, req.user.sub, req.user.role);
  }

  @Post(":id/members")
  addMember(
    @Param("id") id: string,
    @Body() dto: AddProjectMemberDto,
    @Req() req
  ) {
    return this.projectsService.addMember(id, dto, req.user.sub, req.user.role);
  }

  @Delete(":id/members/:memberId")
  removeMember(
    @Param("id") id: string,
    @Param("memberId") memberId: string,
    @Req() req
  ) {
    return this.projectsService.removeMember(
      id,
      memberId,
      req.user.sub,
      req.user.role
    );
  }
}
